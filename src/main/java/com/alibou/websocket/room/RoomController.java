package com.alibou.websocket.room;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

@RestController
@RequestMapping("/api/v1/rooms")
@CrossOrigin(origins = "http://localhost:8082", allowCredentials = "true")
public class RoomController {

    @Autowired
    private RoomService roomService;


    private static final String UPLOAD_DIR = System.getProperty("user.dir") + "/uploads/";

    @PostMapping("/upload")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Fichier vide"));
        }
        try {
            File uploadDir = new File(UPLOAD_DIR);
            if (!uploadDir.exists()) {
                uploadDir.mkdirs();
            }


            String fileName = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
            Path path = Paths.get(UPLOAD_DIR + fileName);
            Files.write(path, file.getBytes());


            String fileUrl = "/uploads/" + fileName;
            return ResponseEntity.ok(Map.of("fileUrl", fileUrl, "fileName", file.getOriginalFilename()));
        } catch (IOException e) {
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/group")
    public ResponseEntity<?> createGroup(@RequestParam String name, @RequestParam Long creatorId) {
        try {
            RoomMessage room = roomService.createGroupRoom(name, creatorId);
            Map<String, Object> response = new HashMap<>();
            response.put("id", room.getId());
            response.put("name", room.getName());
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/inbox")
    public ResponseEntity<?> getOrCreateInbox(@RequestParam Long userOneId, @RequestParam Long userTwoId) {
        try {
            RoomMessage inbox = roomService.getOrCreateIndividualRoom(userOneId, userTwoId);
            Map<String, Object> response = new HashMap<>();
            response.put("id", inbox.getId());
            response.put("name", inbox.getName() != null ? inbox.getName() : "Discussion Privée");
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    @PostMapping("/{roomId}/join")
    public ResponseEntity<RoomMembers> joinRoom(@PathVariable Long roomId, @RequestParam Long userId) {
        RoomMembers membership = roomService.addMemberToRoom(roomId, userId);
        return ResponseEntity.ok(membership);
    }

    @GetMapping("/all")
    public List<Map<String, Object>> getAllRooms() {
        List<Map<String, Object>> roomList = new ArrayList<>();
        try {
            roomService.findAllRooms().forEach(room -> {
                Map<String, Object> r = new HashMap<>();
                r.put("id", room.getId());
                r.put("isGroup", room.isGroup());

                String roomName = room.getName();
                if (roomName == null || roomName.trim().isEmpty()) {
                    roomName = "Discussion Privée";
                }
                r.put("name", roomName);

                roomList.add(r);
            });
        } catch (Exception e) {
            System.err.println("Erreur getAllRooms: " + e.getMessage());
        }
        return roomList;
    }
}