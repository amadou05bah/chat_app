package com.alibou.websocket.chat;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseBody;
import java.util.List;

@Controller
public class ChatController {

    @Autowired
    private ChatService service;

    @Autowired
    private SimpMessagingTemplate template;

    @MessageMapping("/chat.sendMessage/{roomId}")
    public void sendMessage(
            @DestinationVariable Long roomId,
            @Payload ChatMessage chatMessage
    ) {
        chatMessage.setRoomId(roomId);
        ChatMessage savedMessage = service.newMessage(chatMessage);
        template.convertAndSend("/topic/room/" + roomId, savedMessage);
    }


    @GetMapping("/private/rooms/{roomId}/messages")
    @ResponseBody
    public List<ChatMessage> getRoomHistory(@PathVariable Long roomId) {
        return service.getRoomHistory(roomId);
    }
}