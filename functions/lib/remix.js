"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.remixBlock = void 0;
const functions = __importStar(require("firebase-functions/v1"));
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
exports.remixBlock = functions.https.onCall(async (data, context) => {
    var _a;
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
        visibility: 'public',
        status: 'READY',
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
        type: 'remix',
        lineage: {
            parentId: sourceDocId,
            rootId: ((_a = sourceDocData.lineage) === null || _a === void 0 ? void 0 : _a.rootId) || sourceDocId,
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
//# sourceMappingURL=remix.js.map