package com.mycompany.englishtutor.module.matching.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.verifyNoInteractions;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.security.crypto.password.PasswordEncoder;

import com.mycompany.englishtutor.module.user.repository.UserRepository;

@ExtendWith(MockitoExtension.class)
class ParentAccountServiceTest {

    @Mock
    JdbcTemplate jdbcTemplate;

    @Mock
    UserRepository userRepository;

    @Mock
    PasswordEncoder passwordEncoder;

    @InjectMocks
    ParentAccountService service;

    @Test
    void ensureParent_phoneHasRecord_reusesItAndCreatesNothing() {
        doReturn(List.of(new ParentAccountService.PhoneStatus("NO_ACCOUNT", 3L, "Phạm Thu Hà", 0)))
                .when(jdbcTemplate)
                .query(anyString(), any(RowMapper.class), eq("0911222333"));

        assertEquals(3L, service.ensureParent("Chị Hà", "0911222333"));

        verifyNoInteractions(userRepository, passwordEncoder);
    }
}
