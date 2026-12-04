package com.localite.backend.repository;

import com.localite.backend.model.Message;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {
    @org.springframework.data.jpa.repository.Query("select m from Message m where m.event.id = :eventId and (:before is null or m.id < :before) order by m.id desc")
    List<Message> findPage(@org.springframework.data.repository.query.Param("eventId") Long eventId,
        @org.springframework.data.repository.query.Param("before") Long before, org.springframework.data.domain.Pageable page);
    List<Message> findByEventIdOrderBySentAtAsc(Long eventId);
}
