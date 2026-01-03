package com.rimabdelhadi.bank;

import com.rimabdelhadi.bank.entity.Role;
import com.rimabdelhadi.bank.entity.User;
import com.rimabdelhadi.bank.repository.UserRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class RimAbdelhadiBankApplication {
    public static void main(String[] args) {
        SpringApplication.run(RimAbdelhadiBankApplication.class, args);
    }

    @Bean
    CommandLineRunner initDatabase(UserRepository userRepository, PasswordEncoder passwordEncoder, com.rimabdelhadi.bank.repository.ClientRepository clientRepository, com.rimabdelhadi.bank.repository.CompteBancaireRepository compteRepository) {
        return args -> {
            if (!userRepository.existsByUsername("agent")) {
                User agent = new User();
                agent.setUsername("agent");
                agent.setPassword(passwordEncoder.encode("agent123"));
                agent.setRole(Role.AGENT_GUICHET);
                userRepository.save(agent);
                System.out.println("Agent créé: agent/agent123");
            }

            User clientUser = null;
            if (!userRepository.existsByUsername("client")) {
                User client = new User();
                client.setUsername("client");
                client.setPassword(passwordEncoder.encode("client123"));
                client.setRole(Role.CLIENT);
                clientUser = userRepository.save(client);
                System.out.println("Client créé: client/client123");
            } else {
                clientUser = userRepository.findByUsername("client").orElse(null);
            }

            // Create a Client entity linked to the 'client' user if not present
            if (clientUser != null) {
                if (!clientRepository.existsByNumeroIdentite("C12345678")) {
                    com.rimabdelhadi.bank.entity.Client c = new com.rimabdelhadi.bank.entity.Client();
                    c.setNom("Doe");
                    c.setPrenom("John");
                    c.setNumeroIdentite("C12345678");
                    c.setDateAnniversaire(java.time.LocalDate.of(1990, 1, 1));
                    c.setEmail("john.doe@example.com");
                    c.setAdressePostale("123 Rue Principale, Casablanca");
                    c.setUser(clientUser);
                    com.rimabdelhadi.bank.entity.Client savedClient = clientRepository.save(c);
                    System.out.println("Client créé en base: " + savedClient.getNumeroIdentite());

                    // Create two bank accounts for this client
                    if (!compteRepository.existsByRib("00100100000000000001")) {
                        String rib1 = com.rimabdelhadi.bank.util.RibValidator.generateValidRib("001", "001", "0000000000000001");
                        com.rimabdelhadi.bank.entity.CompteBancaire compte1 = new com.rimabdelhadi.bank.entity.CompteBancaire();
                        compte1.setRib(rib1);
                        compte1.setSolde(new java.math.BigDecimal("1500.00"));
                        compte1.setClient(savedClient);
                        compteRepository.save(compte1);
                        System.out.println("Compte créé: " + rib1);
                    }

                    if (!compteRepository.existsByRib("00100100000000000002")) {
                        String rib2 = com.rimabdelhadi.bank.util.RibValidator.generateValidRib("001", "001", "0000000000000002");
                        com.rimabdelhadi.bank.entity.CompteBancaire compte2 = new com.rimabdelhadi.bank.entity.CompteBancaire();
                        compte2.setRib(rib2);
                        compte2.setSolde(new java.math.BigDecimal("2500.50"));
                        compte2.setClient(savedClient);
                        compteRepository.save(compte2);
                        System.out.println("Compte créé: " + rib2);
                    }
                } else {
                    System.out.println("Client with numeroIdentite C12345678 already exists, skipping client/account creation.");
                }
            }
        };
    }
}