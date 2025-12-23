import { ReaderView } from "@/modules/reader/ReaderView";

// Next.js dynamic route params
export default async function ReadPage({ params }: { params: Promise<{ docId: string }> }) {
    const resolvedParams = await params;
    const { docId } = resolvedParams;

    return <ReaderView docId={docId} />;
}
