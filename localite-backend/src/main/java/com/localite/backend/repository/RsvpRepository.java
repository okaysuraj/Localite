package com.localite.backend.repository;

import com.localite.backend.model.Rsvp;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface RsvpRepository extends JpaRepository<Rsvp, Long> {
    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("select r from Rsvp r where r.ticketId = :ticketId")
    Optional<Rsvp> findLockedByTicketId(@org.springframework.data.repository.query.Param("ticketId") String ticketId);
    List<Rsvp> findByEventId(Long eventId);
    List<Rsvp> findByUserId(Long userId);
    Optional<Rsvp> findByEventIdAndUserId(Long eventId, Long userId);
    Optional<Rsvp> findByTicketId(String ticketId);
}
