package com.alibou.websocket.room;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface RoomMembersRepository extends JpaRepository<RoomMembers, Long> {

    @Query("SELECT m.room.id FROM RoomMembers m WHERE m.userId = :userId")
    List<Long> findRoomIdsByUserId(@Param("userId") Long userId);

    @Query("SELECT m FROM RoomMembers m WHERE m.userId = :userId AND m.room.id = :roomId")
    Optional<RoomMembers> findByUserIdAndRoomId(@Param("userId") Long userId, @Param("roomId") Long roomId);
}