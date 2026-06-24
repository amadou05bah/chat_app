package com.alibou.websocket.chat;

import com.alibou.websocket.user.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.stereotype.Service;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class ChatService {

    @Autowired
    private ChatMessageRepository rep;

    @Autowired
    private UserRepository userRepository;

    public ChatMessage newMessage(ChatMessage chatMessage) {
        chatMessage.setCreatedAt(LocalDateTime.now());

        if (chatMessage.getSender() != null) {
            userRepository.findByUsername(chatMessage.getSender()).ifPresent(user -> {
                chatMessage.setUserId(user.getId());
            });
        }

        if (chatMessage.getUserId() == null) {
            chatMessage.setUserId(1L);
        }
        if (chatMessage.getRoomId() == null) {
            chatMessage.setRoomId(1L);
        }

        System.out.println("Tentative de sauvegarde du message : " + chatMessage.getContent());
        return rep.save(chatMessage);
    }

    public ChatMessage addUser(ChatMessage chatMessage, SimpMessageHeaderAccessor headerAccessor) {
        headerAccessor.getSessionAttributes().put("username", chatMessage.getSender());
        chatMessage.setCreatedAt(LocalDateTime.now());

        if (chatMessage.getSender() != null) {
            userRepository.findByUsername(chatMessage.getSender()).ifPresent(user -> {
                chatMessage.setUserId(user.getId());
            });
        }

        if (chatMessage.getUserId() == null) {
            chatMessage.setUserId(1L);
        }
        if (chatMessage.getRoomId() == null) {
            chatMessage.setRoomId(1L);
        }

        return rep.save(chatMessage);
    }

    public List<ChatMessage> getRoomHistory(Long roomId) {
        List<ChatMessage> history = rep.findByRoomIdOrderByCreatedAtAsc(roomId);

        for (ChatMessage message : history) {
            if (message.getUserId() != null) {
                userRepository.findById(message.getUserId()).ifPresent(user -> {
                    message.setSender(user.getUsername()); 
                });
            }
        }

        return history;
    }
}