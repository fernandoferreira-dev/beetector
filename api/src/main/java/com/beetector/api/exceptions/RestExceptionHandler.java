package com.beetector.api.exceptions;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ControllerAdvice;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/** Converts application exceptions into consistent HTTP error responses. */
@ControllerAdvice
public class RestExceptionHandler extends ResponseEntityExceptionHandler {

    /** Maps missing users to HTTP 404. */
    @ExceptionHandler(UserNotFoundException.class)
    private ResponseEntity<String> userNotFoundHandler(UserNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("User not found with id: " + exception.getMessage());
    }

    @ExceptionHandler(ApiaryNotFoundException.class)
    private ResponseEntity<String> apiaryNotFoundHandler(ApiaryNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("Apiary not found with id: " + exception.getMessage());
    }

    /** Maps duplicate email addresses to HTTP 409. */
    @ExceptionHandler(EmailAlreadyExistsException.class)
    private ResponseEntity<String> emailAlreadyExistsHandler(EmailAlreadyExistsException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body("Email já registrado: " + exception.getMessage());
    }

    /** Maps an incorrect current password to HTTP 400. */
    @ExceptionHandler(InvalidCurrentPasswordException.class)
    private ResponseEntity<String> invalidCurrentPasswordHandler(InvalidCurrentPasswordException exception) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body("A password atual está incorreta.");
    }

    @ExceptionHandler(ClaimCodeNotFoundException.class)
    private ResponseEntity<String> claimCodeNotFoundHandler(ClaimCodeNotFoundException exception) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body("Nenhum recurso corresponde ao código fornecido.");
    }

    @ExceptionHandler(ClaimCodeAlreadyUsedException.class)
    private ResponseEntity<String> claimCodeAlreadyUsedHandler(ClaimCodeAlreadyUsedException exception) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body("Este código já foi utilizado.");
    }
}
