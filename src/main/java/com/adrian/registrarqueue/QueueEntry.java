package com.adrian.registrarqueue;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;

@Entity
@Table(name = "queue_entries")
public class QueueEntry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 100)
    private String studentName;

    @Column(nullable = false, length = 100)
    private String service;

    @Column(length = 20)
    private String status = "Waiting";

    @Column(updatable = false)
    private Instant createdAt;

    protected QueueEntry() {
    }

    public QueueEntry(String studentName, String service) {
        this.studentName = studentName;
        this.service = service;
    }

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = Instant.now();
        }
    }

    public Long getId() {
        return id;
    }

    public String getStudentName() {
        return studentName;
    }

    public String getService() {
        return service;
    }

    public String getQueueNumber() {
        return id == null ? null : "R-" + String.format("%03d", id);
    }

    public String getStatus() {
        return status == null ? "Waiting" : status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}