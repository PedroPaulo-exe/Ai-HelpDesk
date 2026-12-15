package com.pedro.helpdesk.config;

import com.pedro.helpdesk.Service.DBService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

@Configuration
@Profile("dev")
public class DevConfig {

    @Autowired
    private DBService dbService;

    public boolean instanciaDB(){
        if(this.dbService.isBancoVazio()){
            this.dbService.instanciaDB();
            return true;
        }
        return false;
    }

    @Bean
    public CommandLineRunner instanciaDb(){
        return args -> instanciaDB();
    }
}
