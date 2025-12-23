export const generateLineageId = (parentId: string, index: number): string => {
    // Simple mock for now. In production, could be a cryptographic hash of the content + parent.
    return `${parentId}-${index}-${Date.now()}`;
};

export const verifyLineage = (childId: string, parentId: string): boolean => {
    // TODO: Implement cryptographic verification
    return childId.startsWith(parentId);
};
