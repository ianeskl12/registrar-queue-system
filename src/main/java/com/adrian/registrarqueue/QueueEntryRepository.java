package com.adrian.registrarqueue;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QueueEntryRepository
        extends JpaRepository<QueueEntry, Long> {
}