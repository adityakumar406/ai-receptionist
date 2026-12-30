
import { supabase } from './supabase.js';

const chatForm = document.getElementById('aiChatForm');
const messageInput = document.getElementById('aiMessageInput');
const chatMessages = document.getElementById('chatMessages');
const sendBtn = document.getElementById('aiSendBtn');
const chatStatus = document.getElementById('aiChatStatus');

let conversationHistory = [];
let currentUserId = null;
let isSending = false;

// Automatically scroll to the latest message
function scrollToLatest() {
    chatMessages.scrollTo({
        top: chatMessages.scrollHeight,
        behavior: 'smooth'
    });
}

// Display a message
function displayMessage(role, content, createdAt = new Date().toISOString()) {
    chatMessages.querySelector('.chat-empty-state')?.remove();

    const messageElement = document.createElement('article');
    messageElement.className = `chat-message chat-message-${role}`;

    const metadata = document.createElement('div');
    metadata.className = 'chat-message-meta';

    const author = document.createElement('span');
    author.textContent = role === 'user' ? 'You' : 'Receptionist';

    const timestamp = document.createElement('time');
    const date = createdAt ? new Date(createdAt) : null;
    if (date && !Number.isNaN(date.getTime())) {
        timestamp.dateTime = date.toISOString();
        timestamp.textContent = date.toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit'
        });
    }

    metadata.append(author, timestamp);

    const body = document.createElement('p');
    body.className = 'chat-message-content';
    body.textContent = content;

    messageElement.append(metadata, body);
    chatMessages.appendChild(messageElement);

    scrollToLatest();
}

function showEmptyState() {
    const emptyState = document.createElement('div');
    emptyState.className = 'chat-empty-state';

    const heading = document.createElement('strong');
    heading.textContent = 'Start a conversation';

    const description = document.createElement('span');
    description.textContent = 'Your messages will appear here.';

    emptyState.append(heading, description);
    chatMessages.appendChild(emptyState);
}

// Show AI typing indicator
function showTypingIndicator() {
    removeTypingIndicator();

    const indicator = document.createElement('p');

    indicator.id = 'aiTypingIndicator';
    indicator.className = 'ai-typing-indicator';
    indicator.textContent = 'AI is typing...';

    chatMessages.appendChild(indicator);

    scrollToLatest();
}

// Remove AI typing indicator
function removeTypingIndicator() {
    const indicator = document.getElementById(
        'aiTypingIndicator'
    );

    if (indicator) {
        indicator.remove();
    }
}

// Save a message in Supabase
async function saveMessage(role, content) {
    const { error } = await supabase
        .from('ai_conversation_messages')
        .insert({
            user_id: currentUserId,
            role,
            content
        });

    if (error) {
        console.error('Message save error:', error);
        throw error;
    }
}

// Load previous messages
async function loadConversation() {
    chatStatus.textContent = 'Loading previous conversation...';

    const { data, error } = await supabase
        .from('ai_conversation_messages')
        .select('role, content, created_at')
        .eq('user_id', currentUserId)
        .order('created_at', { ascending: true })
        .limit(50);

    if (error) {
        console.error('Conversation loading error:', error);

        chatStatus.textContent =
            'Could not load previous conversation.';

        return;
    }

    conversationHistory = [];
    chatMessages.innerHTML = '';

    (data || []).forEach((item) => {
        displayMessage(item.role, item.content, item.created_at);

        conversationHistory.push({
            role: item.role,
            text: item.content
        });
    });

    if (!data || data.length === 0) {
        showEmptyState();
    }

    scrollToLatest();

    chatStatus.textContent = '';
}

// Initialize chat
async function initializeChat() {
    sendBtn.disabled = true;
    messageInput.disabled = true;

    try {
        const { data, error } = await supabase.auth.getUser();

        if (error || !data.user) {
            chatStatus.textContent =
                'Please log in to use AI chat.';

            return;
        }

        currentUserId = data.user.id;

        await loadConversation();

    } catch (error) {
        console.error('Chat initialization error:', error);

        chatStatus.textContent =
            'Unable to initialize chat. Please refresh the page.';

    } finally {
        if (currentUserId) {
            sendBtn.disabled = false;
            messageInput.disabled = false;
        }
    }
}

// Initialize when page loads
initializeChat();

// Handle chat submission
chatForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const message = messageInput.value.trim();

    // Validate message and login state
    if (!message || !currentUserId || isSending) {
        return;
    }

    isSending = true;

    sendBtn.disabled = true;
    messageInput.disabled = true;
    sendBtn.textContent = 'Sending...';

    chatStatus.textContent = 'Connecting to AI...';

    messageInput.value = '';

    let userMessageSaved = false;

    try {
        // Display and save user message
        displayMessage('user', message);

        await saveMessage('user', message);
        userMessageSaved = true;

        conversationHistory.push({
            role: 'user',
            text: message
        });

        // Show typing indicator
        chatStatus.textContent = 'AI is preparing a response...';
        showTypingIndicator();

        // Call AI Receptionist
        const { data, error } = await supabase.functions.invoke(
            'ai-receptionist',
            {
                body: {
                    message,
                    history: conversationHistory.slice(0, -1)
                }
            }
        );

        removeTypingIndicator();

        if (error) {
            throw new Error(
                error.message || 'Unable to connect to AI service.'
            );
        }

        if (!data || !data.success || !data.reply) {
            throw new Error('Invalid response from AI service.');
        }

        // Save AI response
        await saveMessage('model', data.reply);

        // Display AI response
        displayMessage('model', data.reply);

        conversationHistory.push({
            role: 'model',
            text: data.reply
        });

        chatStatus.textContent = '';

    } catch (error) {
        console.error('AI Chat Error:', error);

        removeTypingIndicator();

        // Remove failed user message from local history
        if (userMessageSaved) {
            conversationHistory.pop();
        }

        // Restore original message
        messageInput.value = message;

        chatStatus.textContent =
            'Sorry, something went wrong. Please check your connection and try again.';

    } finally {
        removeTypingIndicator();

        isSending = false;

        sendBtn.disabled = false;
        messageInput.disabled = false;
        sendBtn.textContent = 'Send';

        messageInput.focus();

        scrollToLatest();
    }
});
