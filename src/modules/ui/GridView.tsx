'use client';

import React from 'react';
import { useRemoteConfig } from '@/lib/remoteConfigContext';
import { FileText, MoreVertical } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import Link from 'next/link';

export const GridView = () => {
    const { primaryColor } = useRemoteConfig();
    const [docs, setDocs] = React.useState<any[]>([]);
    const [loading, setLoading] = React.useState(true);

    React.useEffect(() => {
        // Subscribe to documents collection
        const q = query(
            collection(db, "documents"),
            orderBy("createdAt", "desc")
        );

        const unsubscribe = onSnapshot(q, (snapshot: any) => {
            const documents = snapshot.docs.map((doc: any) => ({
                id: doc.id,
                ...doc.data()
            }));
            setDocs(documents);
            setLoading(false);
        }, (error: any) => {
            console.error("Error fetching documents:", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, []);

    if (loading) {
        return <div className="p-8 text-center text-gray-500">Loading library...</div>;
    }

    return (
        <div className="w-full">
            <h2 className="text-xl font-semibold mb-4 text-gray-800">Your Library</h2>

            {docs.length === 0 ? (
                <div className="text-center p-12 border-2 border-dashed border-gray-200 rounded-xl">
                    <p className="text-gray-500">No documents yet. Upload a PDF to get started!</p>
                </div>
            ) : (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {docs.map((doc) => (
                        <Link href={`/read/${doc.id}`} key={doc.id} className="group relative bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden hover:shadow-md transition-shadow block flex flex-col h-full">
                            {/* Preview Placeholder */}
                            <div className="aspect-[3/4] bg-gray-100 relative flex items-center justify-center group-hover:bg-gray-50 transition-colors shrink-0">
                                <FileText className="w-12 h-12 text-gray-300 group-hover:text-indigo-400 transition-colors" />
                                {doc.status === 'PROCESSED' && (
                                    <div className="absolute top-2 right-2 w-2 h-2 bg-green-500 rounded-full" title="Processed"></div>
                                )}
                            </div>

                            {/* Card Footer */}
                            <div className="p-3 flex-1 flex flex-col">
                                <div className="flex justify-between items-start">
                                    <h3 className="font-medium text-gray-900 truncate pr-2 text-sm" title={doc.title}>
                                        {doc.title || "Untitled Doc"}
                                    </h3>
                                    <button className="text-gray-400 hover:text-gray-600">
                                        <MoreVertical className="w-4 h-4" />
                                    </button>
                                </div>

                                {/* Summary Snippet */}
                                <p className="text-xs text-gray-500 mt-2 line-clamp-2 max-w-full">
                                    {doc.summary || "No summary available."}
                                </p>

                                <div className="flex justify-between mt-auto pt-3 text-xs text-gray-400">
                                    <span>{doc.blockCount || 0} blocks</span>
                                    <span>
                                        {doc.createdAt?.seconds
                                            ? new Date(doc.createdAt.seconds * 1000).toLocaleDateString()
                                            : 'Just now'}
                                    </span>
                                </div>
                            </div>
                        </Link>
                    ))}
                </div>
            )}
        </div>
    );
};
