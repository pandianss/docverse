'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Highlighter, Share, GitFork } from 'lucide-react';
import { useRemoteConfig } from '@/lib/remoteConfigContext';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { getFunctions, httpsCallable } from 'firebase/functions';

interface Props {
    blockId: string;
    docId: string;
    text: string;
    type: 'paragraph' | 'header' | 'list' | 'image_caption';
}

export const HighlightableBlock: React.FC<Props> = ({ blockId, docId, text, type }) => {
    const [showTooltip, setShowTooltip] = useState(false);
    const [tooltipPos, setTooltipPos] = useState({ x: 0, y: 0 });
    const [selectedText, setSelectedText] = useState('');
    const [selectionRange, setSelectionRange] = useState<{ start: number; end: number } | null>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const { primaryColor } = useRemoteConfig();
    const [remixing, setRemixing] = useState(false);

    useEffect(() => {
        const handleSelection = () => {
            const selection = window.getSelection();
            if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
                setShowTooltip(false);
                return;
            }

            const range = selection.getRangeAt(0);
            const container = containerRef.current;

            // Ensure selection is within this block
            if (container && container.contains(range.commonAncestorContainer)) {
                const textContent = container.textContent || '';
                const selectedStr = selection.toString();

                // Simple heuristic for start index (MVP only - repeated text might bug out)
                // comprehensive solution requires traversing nodes
                const start = textContent.indexOf(selectedStr);

                if (start !== -1) {
                    const rect = range.getBoundingClientRect();
                    // Calculate position relative to viewport, adjust for scroll handled by fixed/absolute
                    // Using logic to place tooltip above selection
                    setTooltipPos({
                        x: rect.left + rect.width / 2,
                        y: rect.top - 10
                    });
                    setSelectedText(selectedStr);
                    setSelectionRange({ start, end: start + selectedStr.length });
                    setShowTooltip(true);
                }
            }
        };

        document.addEventListener('selectionchange', handleSelection);
        return () => document.removeEventListener('selectionchange', handleSelection);
    }, [text]);

    const handleHighlight = async () => {
        if (!auth.currentUser) {
            alert("Please sign in to highlight");
            return;
        }

        try {
            await addDoc(collection(db, 'highlights'), {
                blockId,
                docId,
                userId: auth.currentUser.uid,
                text: selectedText,
                range: selectionRange,
                color: 'yellow', // Default for now
                createdAt: serverTimestamp()
            });

            // Clear selection
            window.getSelection()?.removeAllRanges();
            setShowTooltip(false);
            alert("Highlight saved!"); // MVP feedback
        } catch (e) {
            console.error("Error saving highlight:", e);
        }
    };

    const handleRemix = async () => {
        if (!auth.currentUser) {
            alert("Please sign in to remix");
            return;
        }
        setRemixing(true);
        try {
            const functions = getFunctions();
            const remixBlockFn = httpsCallable(functions, 'remixBlock');

            await remixBlockFn({
                sourceBlockId: blockId,
                sourceDocId: docId
            });

            alert("Remixed to your library!");
            setShowTooltip(false);
        } catch (error) {
            console.error("Remix failed:", error);
            alert("Failed to remix. Try again.");
        } finally {
            setRemixing(false);
        }
    };

    // Render content based on type
    const renderContent = () => {
        const className = "cursor-text leading-relaxed selection:bg-yellow-200 selection:text-black";
        switch (type) {
            case 'header':
                return <h2 className={`text-2xl font-bold text-gray-900 mt-8 mb-4 tracking-tight ${className}`}>{text}</h2>;
            case 'list':
                return <li className={`text-lg text-gray-800 ${className}`}>{text}</li>;
            default:
                return <p className={`text-lg text-gray-700 ${className}`}>{text}</p>;
        }
    };

    return (
        <div ref={containerRef} className="relative mb-6">
            {/* Tooltip */}
            {showTooltip && (
                <div
                    className="fixed z-50 transform -translate-x-1/2 -translate-y-full bg-gray-900 text-white px-2 py-1.5 rounded-lg shadow-xl flex gap-2 items-center text-xs font-medium animate-in fade-in zoom-in-95 duration-200"
                    style={{ left: tooltipPos.x, top: tooltipPos.y }}
                >
                    <button
                        onClick={handleHighlight}
                        className="flex items-center gap-1 hover:text-yellow-400 transition-colors px-2 border-r border-gray-700"
                    >
                        <Highlighter className="w-3 h-3" />
                        Highlight
                    </button>
                    <button
                        onClick={handleRemix}
                        disabled={remixing}
                        className="flex items-center gap-1 hover:text-green-400 transition-colors px-2 border-r border-gray-700"
                    >
                        <GitFork className={`w-3 h-3 ${remixing ? 'animate-spin' : ''}`} />
                        {remixing ? '...' : 'Remix'}
                    </button>
                    <button className="flex items-center gap-1 hover:text-indigo-400 transition-colors px-1">
                        <Share className="w-3 h-3" />
                    </button>

                    {/* Arrow */}
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 rotate-45 w-2 h-2 bg-gray-900" />
                </div>
            )}

            {renderContent()}
        </div>
    );
};
