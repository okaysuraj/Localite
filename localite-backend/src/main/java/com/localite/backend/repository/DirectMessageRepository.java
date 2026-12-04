package com.localite.backend.repository;

import com.localite.backend.model.DirectMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DirectMessageRepository extends JpaRepository<DirectMessage, Long> {
    @Query("select d from DirectMessage d where ((d.sender.id = :userId and d.receiver.id = :otherId) or (d.sender.id = :otherId and d.receiver.id = :userId)) and (:before is null or d.id < :before) order by d.id desc")
    List<DirectMessage> findPage(@org.springframework.data.repository.query.Param("userId") Long userId,
        @org.springframework.data.repository.query.Param("otherId") Long otherId,
        @org.springframework.data.repository.query.Param("before") Long before, org.springframework.data.domain.Pageable page);
    
    @Query("SELECT dm FROM DirectMessage dm WHERE (dm.sender.id = :userId1 AND dm.receiver.id = :userId2) OR (dm.sender.id = :userId2 AND dm.receiver.id = :userId1) ORDER BY dm.sentAt ASC")
    List<DirectMessage> findConversation(Long userId1, Long userId2);
    
    List<DirectMessage> findBySenderIdOrReceiverIdOrderBySentAtDesc(Long senderId, Long receiverId);
}
