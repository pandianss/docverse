import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const remixBlock = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in to remix.");
    }

    const { sourceBlockId, sourceDocId } = data;
    const userId = context.auth.uid;

    // 1. Validation
    const sourceBlockSnap = await db.collection("blocks").doc(sourceBlockId).get();
    if (!sourceBlockSnap.exists) {
        throw new functions.https.HttpsError("not-found", "Source block not found.");
    }
    const sourceBlockData = sourceBlockSnap.data() || {};

    const sourceDocSnap = await db.collection("documents").doc(sourceDocId).get();
    const sourceDocData = sourceDocSnap.data() || {};

    // 2. Permission Check (MVP: Is it public?)
    // In production, this would use a shared library with firestore.rules logic
    if (sourceDocData.visibility === 'private' && sourceDocData.ownerId !== userId) {
        throw new functions.https.HttpsError("permission-denied", "Cannot remix private content.");
    }

    // 3. Create Remix Document (A new "Nano-Document" from this block)
    // Logic: A remix creates a new Document containing just this block (for now) via lineage.
    const newDocRef = db.collection("documents").doc();
    const newBlockRef = db.collection("blocks").doc();

    const batch = db.batch();

    // New Document Metadata
    batch.set(newDocRef, {
        title: `Remix of ${sourceDocData.title || 'Unknown'}`,
        ownerId: userId,
        visibility: 'public', // Default to public for viral loop
        status: 'READY',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        type: 'remix',
        lineage: {
            parentId: sourceDocId,
            rootId: sourceDocData.lineage?.rootId || sourceDocId, // Point to original root
            originalAuthorId: sourceDocData.ownerId || 'unknown'
        },
        blockCount: 1
    });

    // New Block Data (Copy content, maintain semantics)
    batch.set(newBlockRef, {
        docId: newDocRef.id,
        text: sourceBlockData.text,
        type: sourceBlockData.type,
        order: 0,
        remixSourceBlockId: sourceBlockId
    });

    // 4. Update Stats on Source (Economy Module)
    const sourceStatsRef = db.collection("stats").doc(sourceDocId);
    batch.set(sourceStatsRef, {
        remixCount: admin.firestore.FieldValue.increment(1)
    }, { merge: true });

    await batch.commit();

    return {
        success: true,
        newDocId: newDocRef.id
    };
});
