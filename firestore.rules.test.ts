import { describe, it, beforeAll, afterAll, beforeEach } from 'vitest';
import {
  initializeTestEnvironment,
  RulesTestEnvironment,
  assertFails,
  assertSucceeds,
} from '@firebase/rules-unit-testing';
import * as fs from 'fs';

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: 'single-mother-security-test',
    firestore: {
      rules: fs.readFileSync('./firestore.rules', 'utf8'),
      host: 'localhost',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
});

describe('Firestore Security Rules: Anonymous Post & Comment Authors Isolation', () => {
  it('allows User A to create and read their own community_post_authors mapping', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/userA').set({
        accountStatus: 'active',
        email: 'userA@example.com',
      });
    });

    const dbA = testEnv.authenticatedContext('userA', {
      email: 'userA@example.com',
      email_verified: true,
    }).firestore();

    const authorMapRef = dbA.doc('community_post_authors/post-alpha');
    await assertSucceeds(
      authorMapRef.set({
        postId: 'post-alpha',
        authorId: 'userA',
        createdAt: new Date(),
      })
    );

    await assertSucceeds(authorMapRef.get());
  });

  it('DENIES User B from reading User A community_post_authors mapping', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/userA').set({ accountStatus: 'active' });
      await context.firestore().doc('users/userB').set({ accountStatus: 'active' });
      await context.firestore().doc('community_post_authors/post-alpha').set({
        postId: 'post-alpha',
        authorId: 'userA',
        createdAt: new Date(),
      });
    });

    const dbB = testEnv.authenticatedContext('userB', {
      email: 'userB@example.com',
      email_verified: true,
    }).firestore();

    const authorMapRef = dbB.doc('community_post_authors/post-alpha');
    await assertFails(authorMapRef.get());
  });

  it('DENIES User B from listing community_post_authors collection', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/userA').set({ accountStatus: 'active' });
      await context.firestore().doc('users/userB').set({ accountStatus: 'active' });
      await context.firestore().doc('community_post_authors/post-alpha').set({
        postId: 'post-alpha',
        authorId: 'userA',
        createdAt: new Date(),
      });
    });

    const dbB = testEnv.authenticatedContext('userB', {
      email: 'userB@example.com',
      email_verified: true,
    }).firestore();

    const collectionRef = dbB.collection('community_post_authors');
    await assertFails(collectionRef.get());
  });

  it('DENIES User B from reading User A community_comment_authors mapping', async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/userA').set({ accountStatus: 'active' });
      await context.firestore().doc('users/userB').set({ accountStatus: 'active' });
      await context.firestore().doc('community_comment_authors/comment-beta').set({
        commentId: 'comment-beta',
        postId: 'post-alpha',
        authorId: 'userA',
        createdAt: new Date(),
      });
    });

    const dbB = testEnv.authenticatedContext('userB', {
      email: 'userB@example.com',
      email_verified: true,
    }).firestore();

    const commentAuthorRef = dbB.doc('community_comment_authors/comment-beta');
    await assertFails(commentAuthorRef.get());
  });
});
