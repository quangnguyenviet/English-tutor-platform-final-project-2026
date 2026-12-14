package com.mycompany.englishtutor.module.messaging.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import org.junit.jupiter.api.Test;

class PresenceServiceTest {

    private Instant now = Instant.parse("2026-12-02T08:00:00Z");

    private final PresenceService presence = new PresenceService(new Clock() {
        @Override
        public java.time.ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    });

    @Test
    void neverPinged_isOffline() {
        assertFalse(presence.isOnline(1L));
        assertFalse(presence.isOnline(null));
    }

    @Test
    void ping_isOnlineUntilTimeout() {
        presence.ping(1L);

        now = now.plus(PresenceService.TIMEOUT);
        assertTrue(presence.isOnline(1L));

        now = now.plusSeconds(1);
        assertFalse(presence.isOnline(1L));
    }
}
