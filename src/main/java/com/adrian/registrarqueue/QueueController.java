package com.adrian.registrarqueue;

import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.ResponseStatus;

@RestController
public class QueueController {

    private final QueueEntryRepository repository;

    public QueueController(QueueEntryRepository repository) {
        this.repository = repository;
    }

    private final Set<String> services = Set.of(
        "Enrollment",
        "Transcript of Records",
        "Certificate of Enrollment",
        "Other Concerns"
    );

    public record QueueRequest(String studentName, String service) {}

    @PostMapping("/api/queue")
    public String getQueueNumber(@RequestBody QueueRequest request) {

        if (request.studentName() == null
                || request.studentName().isBlank()
                || request.studentName().trim().length() > 100) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid student name."
            );
        }

        if (request.service() == null
                || !services.contains(request.service())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST, "Invalid service."
            );
        }

        QueueEntry entry = new QueueEntry(
            request.studentName().trim(),
            request.service()
        );

        QueueEntry saved = repository.save(entry);
        return saved.getQueueNumber();
    }

    @GetMapping("/api/queue")
 public java.util.List<QueueEntry> getQueueList() {
    return repository.findAll(Sort.by("id").ascending());
    }

    @PostMapping("/api/queue/next")
 public synchronized QueueEntry callNext() {
    java.util.List<QueueEntry> entries =
        repository.findAll(Sort.by("id").ascending());

    boolean hasServing = entries.stream()
        .anyMatch(entry -> "Serving".equals(entry.getStatus()));

    if (hasServing) {
        throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "Complete the current serving first."
        );
    }

    QueueEntry next = entries.stream()
        .filter(entry -> "Waiting".equals(entry.getStatus()))
        .findFirst()
        .orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "No one is waiting in the queue."
        ));

    next.setStatus("Serving");
    return repository.save(next);
 }

    @PostMapping("/api/queue/complete")
    public synchronized QueueEntry completeCurrent() {
        QueueEntry currennt = repository
        .findAll(Sort.by("id").ascending())
        .stream()
        .filter(entry -> "Serving".equals(entry.getStatus()))
        .findFirst()
        .orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND, "No entry is currently being served."
        ));
        currennt.setStatus("Completed");
        return repository.save(currennt);
    }

    public record NowServingResponse(String queueNumber) {}

 @GetMapping("/api/queue/now-serving")
 public NowServingResponse getNowServing() {
    String number = repository
        .findAll(Sort.by("id").ascending())
        .stream()
        .filter(entry -> "Serving".equals(entry.getStatus()))
      .map(entry -> "R-" + String.format("%03d", entry.getId()))
        .findFirst()
        .orElse(null);

    return new NowServingResponse(number);
 }

  @GetMapping("/api/csrf")
  public CsrfToken getCsrfToken(CsrfToken token) {
    return token;
  }

  @DeleteMapping("/api/queue/{id}")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  public synchronized void deleteCompleted(
        @PathVariable("id") Long id) {

    QueueEntry entry = repository.findById(id)
        .orElseThrow(() -> new ResponseStatusException(
            HttpStatus.NOT_FOUND,
            "Queue record not found."
        ));

    if (!"Completed".equals(entry.getStatus())) {
        throw new ResponseStatusException(
            HttpStatus.CONFLICT,
            "Only completed records can be deleted."
        );
    }

    repository.delete(entry);
   }




}