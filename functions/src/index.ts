import * as functions from "firebase-functions/v1";
import * as admin from "firebase-admin";
import { GoogleGenerativeAI } from "@google/generative-ai";

admin.initializeApp();
const db = admin.firestore();

// Initialize Gemini
// Note: In production, store API key in Firebase Secrets: functions.config().gemini.key
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "dummy_key_for_build");
const model = genAI.getGenerativeModel({ model: "gemini-1.5-pro" });

// Define secret injection
export const onFileUpload = functions
    .runWith({ secrets: ["GEMINI_API_KEY"], timeoutSeconds: 300, memory: "1GB" }) // Added timeout and memory for PDF processing
    .storage
    .object()
    .onFinalize(async (object: any) => {
        const filePath = object.name; // e.g., original_pdfs/12345_contract.pdf
        const bucketName = object.bucket;
        const contentType = object.contentType;

        if (!filePath || !filePath.startsWith("original_pdfs/")) {
            console.log("File is not in original_pdfs bucket. Skipping.");
            return;
        }

        if (contentType !== "application/pdf") {
            console.log("File is not a PDF. Skipping.");
            return;
        }

        console.log(`Processing New PDF: ${filePath}`);

        try {
            const bucket = admin.storage().bucket(bucketName);
            const file = bucket.file(filePath);

            // 1. Download file to memory (Buffer)
            const [buffer] = await file.download();

            // 2. Prepare Gemini Prompt
            const prompt = `
      You are an expert Document Derendering Engine. 
      Analyze this PDF page by page. 
      Return a VALID JSON array where each object represents a "Block" of content.
      Schema:
      [
        {
          "text": "The actual text content",
          "type": "paragraph" | "header" | "list" | "image_caption",
          "pageNumber": 1,
          "semanticTag": "summary" | "clause" | "concept"
        }
      ]
      Do not include markdown code blocks. Just the raw JSON array.
    `;

            // 3. Call Gemini (Multimodal)
            const result = await model.generateContent([
                prompt,
                {
                    inlineData: {
                        data: buffer.toString("base64"),
                        mimeType: "application/pdf",
                    },
                },
            ]);

            const response = await result.response;
            const text = response.text();

            // 4. Parse JSON
            // Clean potential markdown wrapping
            const jsonString = text.replace(/```json/g, "").replace(/```/g, "").trim();
            let blocks = [];
            try {
                blocks = JSON.parse(jsonString);
            } catch (e) {
                console.error("Failed to parse JSON blocks", e);
            }

            // 4.5 Generate Summary (Sequential for now, parallelizable in prod)
            // Simply using the first few blocks or a separate call. 
            // For cost efficiency in this MVP, we'll extract the summary from the FIRST block if it's a summary, 
            // OR just take the first 100 chars of the first paragraph.
            // Ideally, we'd do a second call to Gemini: "Summarize this document".
            let summary = "No summary available.";
            if (blocks.length > 0) {
                summary = blocks[0].text.substring(0, 150) + "...";
            }

            // 5. Save to Firestore
            const docId = filePath.split('/').pop()?.split('_')[0] || "unknown_doc";
            const batch = db.batch();

            // Create Document Ref
            const docRef = db.collection("documents").doc(docId);
            batch.set(docRef, {
                title: filePath.split('_').slice(1).join('_'),
                originalFileUrl: `gs://${bucketName}/${filePath}`,
                status: "PROCESSED",
                createdAt: admin.firestore.FieldValue.serverTimestamp(),
                blockCount: blocks.length,
                summary: summary,
                premium: false // Default to free
            }, { merge: true });

            // Create Block Refs
            blocks.forEach((block: any, index: number) => {
                const blockRef = db.collection("blocks").doc(`${docId}_${index}`);
                batch.set(blockRef, {
                    docId: docId,
                    order: index,
                    ...block
                });
            });

            await batch.commit();
            console.log(`Successfully processed ${blocks.length} blocks for doc ${docId}`);

        } catch (error) {
            console.error("Error processing PDF:", error);
            // TODO: Update doc status to 'FAILED'
        }
    });

export const onHighlightCreated = functions.firestore
    .document("highlights/{highlightId}")
    .onCreate(async (snap, context) => {
        const highlight = snap.data();
        const docId = highlight.docId;

        // Get doc metadata to denormalize into feed
        const docSnap = await db.collection("documents").doc(docId).get();
        const docData = docSnap.data() || { title: "Unknown Doc" };

        // Create Feed Item
        await db.collection("feed").add({
            type: "highlight",
            actorId: highlight.userId,
            docId: docId,
            docTitle: docData.title,
            contentSnippet: highlight.text,
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
            highlightId: context.params.highlightId
        });

        console.log(`Feed item created for highlight ${context.params.highlightId}`);
    });

export const toggleLike = functions.https.onCall(async (data, context) => {
    if (!context.auth) {
        throw new functions.https.HttpsError("unauthenticated", "User must be logged in");
    }

    const { feedItemId } = data;
    const userId = context.auth.uid;
    const feedRef = db.collection("feed").doc(feedItemId);
    const likeRef = feedRef.collection("likes").doc(userId);

    const likeSnap = await likeRef.get();

    if (likeSnap.exists) {
        // Unlike
        await likeRef.delete();
        await feedRef.update({
            likeCount: admin.firestore.FieldValue.increment(-1)
        });
        return { liked: false };
    } else {
        // Like
        await likeRef.set({
            createdAt: admin.firestore.FieldValue.serverTimestamp()
        });
        await feedRef.update({
            likeCount: admin.firestore.FieldValue.increment(1)
        });
        return { liked: true };
    }
});

export * from "./remix";
