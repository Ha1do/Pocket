package com.pocket.backend.common;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * When the React build is bundled into the jar, client-side routes
 * (e.g. /inventory) must serve index.html instead of a 404.
 */
@Controller
public class SpaForwardController {

    @GetMapping({"/tasks", "/tasks/**", "/schedule", "/schedule/**", "/inventory", "/inventory/**"})
    public String forward() {
        return "forward:/index.html";
    }
}
