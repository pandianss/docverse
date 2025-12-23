export const getSubscriptionStatus = async (userId: string): Promise<'free' | 'premium'> => {
    // Mock logic: 50/50 chance of being premium for demo purposes, 
    // or we can hardcode for the "demo" user.

    // In a real app: await db.collection('subscriptions').doc(userId).get();
    return 'premium';
};
