export async function sendTelegramNotification(message: string) {
  try {
    const response = await fetch('/api/notify-telegram', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message }),
    });
    if (!response.ok) {
      throw new Error('Failed to send notification');
    }
    return await response.json();
  } catch (error) {
    console.error('Notification error:', error);
    return { error };
  }
}
