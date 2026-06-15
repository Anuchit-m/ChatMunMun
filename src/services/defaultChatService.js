// Default Chat App Service
export const getDefaultChat = () => {
  return {
    id: 'default_chat_app',
    name: 'Chat App',
    avatar: require('../../assets/chatmunmun.png'), // ใช้ require สำหรับ local image
    lastMessage: 'Welcome to ChatMunMun!',
    time: 'now',
    isDefault: true,
    isBot: true
  };
};

export const getDefaultChatMessages = () => {
  return [
    {
      id: 'welcome_1',
      text: 'Welcome to ChatMunMun! 🎉',
      senderId: 'system',
      timestamp: new Date('2025-01-01T00:00:01.000Z'),
      type: 'text'
    },
    {
      id: 'welcome_2', 
      text: 'Here you can chat with your friends in real-time, share moments, and stay connected.',
      senderId: 'system',
      timestamp: new Date('2025-01-01T00:00:02.000Z'),
      type: 'text'
    },
    {
      id: 'welcome_3',
      text: 'To get started:\n• Add friends from the Friends tab\n• Start chatting instantly\n• Enjoy seamless messaging!',
      senderId: 'system',
      timestamp: new Date('2025-01-01T00:00:03.000Z'),
      type: 'text'
    },
    {
      id: 'welcome_4',
      text: 'Have a great time chatting! 💬✨',
      senderId: 'system', 
      timestamp: new Date('2025-01-01T00:00:04.000Z'),
      type: 'text'
    }
  ];
}; 