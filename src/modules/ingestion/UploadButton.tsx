'use client';

import React, { useState, useRef } from 'react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '@/lib/firebase';
import { Upload, FileText, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export const UploadButton = () => {
    const [uploading, setUploading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            setError('Please upload a valid PDF file.');
            return;
        }

        setError(null);
        setUploading(true);
        setSuccess(false);
        setProgress(0);

        // Naming convention: original_pdfs/{timestamp}_{filename} to avoid simple collisions
        const fileName = `${Date.now()}_${file.name}`;
        const storageRef = ref(storage, `original_pdfs/${fileName}`);
        const uploadTask = uploadBytesResumable(storageRef, file);

        uploadTask.on('state_changed',
            (snapshot) => {
                const prog = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                setProgress(prog);
            },
            (err) => {
                console.error("Upload failed", err);
                setError('Upload failed. Please try again.');
                setUploading(false);
            },
            async () => {
                const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
                console.log('File available at', downloadURL);
                setUploading(false);
                setSuccess(true);
                // In a real app, we would write to Firestore here to create the 'document' entry
                // For MVP Step 1, we just verify storage upload.
            }
        );
    };

    return (
        <div className="flex flex-col items-center gap-4 p-6 border-2 border-dashed border-gray-300 rounded-xl hover:border-indigo-500 transition-colors bg-gray-50/50 hover:bg-indigo-50/10 group cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
        >
            <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept="application/pdf"
                onChange={handleFileChange}
            />

            <div className="p-4 bg-white rounded-full shadow-sm group-hover:scale-110 transition-transform">
                {uploading ? (
                    <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
                ) : success ? (
                    <CheckCircle className="w-8 h-8 text-green-500" />
                ) : (
                    <Upload className="w-8 h-8 text-indigo-600" />
                )}
            </div>

            <div className="text-center">
                <h3 className="font-semibold text-gray-900 border-b-2 border-transparent group-hover:border-indigo-600 inline-block">
                    {uploading ? 'Uploading...' : success ? 'Upload Complete' : 'Upload PDF'}
                </h3>
                <p className="text-sm text-gray-500 mt-1">
                    {uploading ? `${Math.round(progress)}%` : 'Drag & drop or click to browse'}
                </p>
            </div>

            {error && (
                <div className="flex items-center gap-2 text-red-500 text-sm mt-2">
                    <AlertCircle className="w-4 h-4" />
                    <span>{error}</span>
                </div>
            )}
        </div>
    );
};
