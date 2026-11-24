
package com.labconnect.labconnect.controller;

import com.labconnect.labconnect.entity.Notification;
import com.labconnect.labconnect.service.NotificationService;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
@CrossOrigin(origins = "*")
public class NotificationController {

    private final NotificationService notificationService;

    public NotificationController(NotificationService notificationService) {
        this.notificationService = notificationService;
    }

    @GetMapping("/medecin/{medecinId}")
    public ResponseEntity<List<Notification>> getNotificationsDuMedecin(
            @PathVariable String medecinId
    ) {
        return ResponseEntity.ok(
                notificationService.getNotificationsDuMedecin(medecinId)
        );
    }

    @PatchMapping("/{id}/lue")
    public ResponseEntity<Notification> marquerCommeLue(
            @PathVariable String id
    ) {
        return ResponseEntity.ok(
                notificationService.marquerCommeLue(id)
        );
    }
}
