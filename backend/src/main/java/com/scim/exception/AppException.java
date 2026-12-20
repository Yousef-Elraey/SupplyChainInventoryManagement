package com.scim.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/** Base class of all business errors. The HTTP status is chosen here, services only throw the exceptions. */
@Getter
public class AppException extends RuntimeException {
    private final HttpStatus status;

    public AppException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }
}
