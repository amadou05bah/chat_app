package com.alibou.websocket.room;

import org.springframework.data.repository.CrudRepository;

public interface RoomRepository extends CrudRepository<RoomMessage, Long> {
}
