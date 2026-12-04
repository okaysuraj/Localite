package com.localite.backend;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

@SpringBootApplication
@org.springframework.scheduling.annotation.EnableScheduling
public class LocaliteBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(LocaliteBackendApplication.class, args);
	}

}
