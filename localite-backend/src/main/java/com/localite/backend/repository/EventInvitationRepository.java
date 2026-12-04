package com.localite.backend.repository;
import com.localite.backend.model.EventInvitation;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
public interface EventInvitationRepository extends JpaRepository<EventInvitation,Long> {
    java.util.List<EventInvitation> findByRecipientIdAndStatus(Long recipient,String status);
    Optional<EventInvitation> findByEventIdAndRecipientId(Long event,Long recipient);
}
