package com.smarttask.backend.security;

public record ApiError(
        String timestamp,
        int status,
        String error,
        String path
) {
}

