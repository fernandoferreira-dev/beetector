package com.beetector.api.controllers;

import com.beetector.api.config.ApiController;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/users/{userId}/hives/{hiveId}/")
public class ReadingsController implements ApiController {

}
