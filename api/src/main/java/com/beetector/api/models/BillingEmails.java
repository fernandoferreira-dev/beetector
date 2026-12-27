package com.beetector.api.models;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/** Billing e-mail of a user. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Entity
public class BillingEmails {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer emailId;
    private Integer userId;
    private String email;
}
