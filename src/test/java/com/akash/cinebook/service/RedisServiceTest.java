
package com.akash.cinebook.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.Duration;
import java.util.UUID;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class RedisServiceTest {

    @Autowired
    private RedisService redisService;

    @Test
    void shouldLockAndUnlockSeat() {

        String key = "test:seat:" + UUID.randomUUID();
        String user = "customer@example.com";

        // First customer should acquire the lock
        assertTrue(redisService.lockSeat(
                key, user, Duration.ofMinutes(5)));

        // Second customer should not acquire the same lock
        assertFalse(redisService.lockSeat(
                key, "another@example.com", Duration.ofMinutes(5)));

        // Verify lock owner
        assertEquals(user, redisService.getSeatLockOwner(key));

        // Another customer must not release this lock
        assertFalse(redisService.unlockSeat(
                key, "another@example.com"));

        assertEquals(user, redisService.getSeatLockOwner(key));

        // Release the lock using the correct owner
        assertTrue(redisService.unlockSeat(key, user));

        // Verify lock is released
        assertNull(redisService.getSeatLockOwner(key));

        // Another customer can now acquire it
        assertTrue(redisService.lockSeat(
                key, "another@example.com", Duration.ofMinutes(5)));

        // Clean up
        redisService.unlockSeat(key, "another@example.com");
    }

    @Test
    void shouldAutomaticallyExpireSeatLock() {

        String key = "test:seat:ttl:" + UUID.randomUUID();
        String user = "customer@example.com";

        // Acquire lock for 2 seconds
        assertTrue(redisService.lockSeat(
                key, user, Duration.ofSeconds(2)));

        // Lock should initially exist
        assertEquals(user, redisService.getSeatLockOwner(key));

        // Wait for Redis TTL to expire
        try {
            Thread.sleep(2500);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            fail("Test interrupted");
        }

        // Lock should automatically disappear
        assertNull(redisService.getSeatLockOwner(key));
    }


    @Test
    void shouldLockMultipleSeatsAtomically() {

        String seatA1 = "test:seat:" + UUID.randomUUID();
        String seatA2 = "test:seat:" + UUID.randomUUID();
        String seatA3 = "test:seat:" + UUID.randomUUID();

        String user1 = "customer1@example.com";
        String user2 = "customer2@example.com";

        // Customer 2 already owns A3
        assertTrue(redisService.lockSeat(
                seatA3, user2, Duration.ofMinutes(5)));

        // Customer 1 requests A1, A2 and A3
        boolean result = redisService.lockMultipleSeats(
                List.of(seatA1, seatA2, seatA3),
                user1,
                Duration.ofMinutes(5)
        );

        // Entire request must fail
        assertFalse(result);

        // A1 and A2 must remain unlocked
        assertNull(redisService.getSeatLockOwner(seatA1));
        assertNull(redisService.getSeatLockOwner(seatA2));

        // A3 must remain owned by customer 2
        assertEquals(user2, redisService.getSeatLockOwner(seatA3));

        // Clean up
        redisService.unlockSeat(seatA3, user2);
    }


    @Test
    void shouldLockAllSeatsWhenAvailable() {

        String seatA1 = "test:seat:" + UUID.randomUUID();
        String seatA2 = "test:seat:" + UUID.randomUUID();
        String seatA3 = "test:seat:" + UUID.randomUUID();

        String user = "customer@example.com";

        boolean result = redisService.lockMultipleSeats(
                List.of(seatA1, seatA2, seatA3),
                user,
                Duration.ofMinutes(5)
        );

        assertTrue(result);

        assertEquals(user, redisService.getSeatLockOwner(seatA1));
        assertEquals(user, redisService.getSeatLockOwner(seatA2));
        assertEquals(user, redisService.getSeatLockOwner(seatA3));

        // Clean up
        redisService.unlockSeat(seatA1, user);
        redisService.unlockSeat(seatA2, user);
        redisService.unlockSeat(seatA3, user);
    }


}
