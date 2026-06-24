package com.alibou.websocket.room;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class RoomService {

    @Autowired
    private RoomRepository roomRepository;

    @Autowired
    private RoomMembersRepository membersRepository;

    @Transactional
    public RoomMessage createGroupRoom(String name, Long creatorId) {
        RoomMessage group = RoomMessage.builder()
                .name(name)
                .isGroup(true)
                .createdAt(LocalDateTime.now())
                .build();

        RoomMessage savedGroup = roomRepository.save(group);

        RoomMembers membership = RoomMembers.builder()
                .userId(creatorId)
                .room(savedGroup)
                .build();

        membersRepository.save(membership);
        return savedGroup;
    }

    @Transactional
    public RoomMessage getOrCreateIndividualRoom(Long userOneId, Long userTwoId) {
        List<Long> roomIdsUserOne = membersRepository.findRoomIdsByUserId(userOneId);
        List<Long> roomIdsUserTwo = membersRepository.findRoomIdsByUserId(userTwoId);

        roomIdsUserOne.retainAll(roomIdsUserTwo);

        for (Long roomId : roomIdsUserOne) {
            Optional<RoomMessage> roomOpt = roomRepository.findById(roomId);
            if (roomOpt.isPresent() && !roomOpt.get().isGroup()) {
                return roomOpt.get();
            }
        }

        RoomMessage inbox = RoomMessage.builder()
                .name("DM-" + userOneId + "-" + userTwoId)
                .isGroup(false)
                .createdAt(LocalDateTime.now())
                .build();

        RoomMessage savedInbox = roomRepository.save(inbox);

        RoomMembers memberOne = RoomMembers.builder().userId(userOneId).room(savedInbox).build();
        RoomMembers memberTwo = RoomMembers.builder().userId(userTwoId).room(savedInbox).build();

        membersRepository.save(memberOne);
        membersRepository.save(memberTwo);

        return savedInbox;
    }

    @Transactional
    public RoomMembers addMemberToRoom(Long roomId, Long userId) {
        RoomMessage room = roomRepository.findById(roomId)
                .orElseThrow(() -> new IllegalArgumentException("Room introuvable"));

        Optional<RoomMembers> existing = membersRepository.findByUserIdAndRoomId(userId, roomId);
        if (existing.isPresent()) {
            return existing.get();
        }

        RoomMembers membership = RoomMembers.builder()
                .userId(userId)
                .room(room)
                .build();

        return membersRepository.save(membership);
    }

    public List<RoomMessage> findAllRooms() {
        List<RoomMessage> rooms = new ArrayList<>();
        roomRepository.findAll().forEach(rooms::add);
        return rooms;
    }
}