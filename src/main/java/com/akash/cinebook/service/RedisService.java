
package com.akash.cinebook.service;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.List;

@Service
public class RedisService {

    private final StringRedisTemplate redisTemplate;

    public RedisService(StringRedisTemplate redisTemplate) {
        this.redisTemplate = redisTemplate;
    }

    // Lock a single seat
    public boolean lockSeat(String key, String userEmail, Duration duration) {

        Boolean result = redisTemplate.opsForValue()
                .setIfAbsent(key, userEmail, duration);

        return Boolean.TRUE.equals(result);
    }

    // Atomically lock multiple seats
    public boolean lockMultipleSeats(
            List<String> keys,
            String userEmail,
            Duration duration
    ) {

        if (keys == null || keys.isEmpty()) {
            return false;
        }

        String luaScript = """
                for i = 1, #KEYS do
                    if redis.call("EXISTS", KEYS[i]) == 1 then
                        return 0
                    end
                end

                for i = 1, #KEYS do
                    redis.call("SET", KEYS[i], ARGV[1], "PX", ARGV[2])
                end

                return 1
                """;

        DefaultRedisScript<Long> script = new DefaultRedisScript<>();
        script.setScriptText(luaScript);
        script.setResultType(Long.class);

        Long result = redisTemplate.execute(
                script,
                keys,
                userEmail,
                String.valueOf(duration.toMillis())
        );

        return result != null && result == 1L;
    }

    // Unlock only if the requesting user owns the lock
    public boolean unlockSeat(String key, String userEmail) {

        String luaScript = """
                if redis.call("GET", KEYS[1]) == ARGV[1] then
                    return redis.call("DEL", KEYS[1])
                else
                    return 0
                end
                """;

        DefaultRedisScript<Long> script = new DefaultRedisScript<>();
        script.setScriptText(luaScript);
        script.setResultType(Long.class);

        Long result = redisTemplate.execute(
                script,
                List.of(key),
                userEmail
        );

        return result != null && result == 1L;
    }

    // Get the current owner of a seat lock
    public String getSeatLockOwner(String key) {
        return redisTemplate.opsForValue().get(key);
    }
}
