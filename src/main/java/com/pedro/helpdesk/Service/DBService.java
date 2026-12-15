package com.pedro.helpdesk.Service;

import com.pedro.helpdesk.classes.Chamado;
import com.pedro.helpdesk.classes.Cliente;
import com.pedro.helpdesk.classes.Tecnico;
import com.pedro.helpdesk.enums.Perfil;
import com.pedro.helpdesk.enums.Prioridade;
import com.pedro.helpdesk.enums.Status;
import com.pedro.helpdesk.repository.ChamadoRepository;
import com.pedro.helpdesk.repository.ClienteRepository;
import com.pedro.helpdesk.repository.PessoaRepository;
import com.pedro.helpdesk.repository.TecnicoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Arrays;

@Service
public class DBService {
    @Autowired
    private TecnicoRepository tecnicoRepository;

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private ChamadoRepository chamadoRepository;

    @Autowired
    private PessoaRepository pessoaRepository;

    @Autowired
    private BCryptPasswordEncoder encoder;

    public boolean isBancoVazio(){
        return pessoaRepository.count() == 0;
    }

    @Transactional
    public void instanciaDB(){
        Tecnico tecnico = new Tecnico(null, "Pedro","12365772560","pedro@helpdesk.com", encoder.encode("123"));
        tecnico.addPerfil(Perfil.ADMIN);
        Tecnico tecnico2 = new Tecnico(null, "Fulano de Tal","52601815906","fulano.tal@helpdesk.com", encoder.encode("123"));
        Tecnico tecnico3 = new Tecnico(null, "Ciclano da Silva","08301661305","ciclano.silva@helpdesk.com", encoder.encode("123"));
        Tecnico tecnico4 = new Tecnico(null, "Beltrano Pereira","18609139034","beltrano.pereira@helpdesk.com", encoder.encode("123"));

        Cliente cliente = new Cliente(null, "Fulana de Tal","69846810490","fulana.tal@empresa.com", encoder.encode("ily"));
        Cliente cliente2 = new Cliente(null, "Ciclana Souza","99603082430","ciclana.souza@empresa.com", encoder.encode("123"));
        Cliente cliente3 = new Cliente(null, "Beltrana Oliveira","62819482112","beltrana.oliveira@empresa.com", encoder.encode("123"));
        Cliente cliente4 = new Cliente(null, "João Ninguém","99351819019","joao.ninguem@empresa.com", encoder.encode("123"));

        Chamado chamado = new Chamado(null, Prioridade.BAIXA, Status.ANDAMENTO, "Chamado 01", "Primeiro Chamado", tecnico, cliente);
        chamado.setDataAbertura(LocalDate.now().minusDays(6));

        Chamado chamado2 = new Chamado(null, Prioridade.ALTA, Status.ABERTO, "Servidor de arquivos fora do ar",
                "Ninguém do financeiro consegue acessar a pasta compartilhada desde as 8h. O fechamento do mês está parado.", tecnico2, cliente2);
        chamado2.setDataAbertura(LocalDate.now());

        Chamado chamado3 = new Chamado(null, Prioridade.MEDIA, Status.ANDAMENTO, "Impressora do 2º andar atolando papel",
                "A impressora atola a cada 10 folhas. Dá para usar a do 3º andar enquanto isso.", tecnico3, cliente3);
        chamado3.setDataAbertura(LocalDate.now().minusDays(2));

        Chamado chamado4 = new Chamado(null, Prioridade.BAIXA, Status.ENCERRADO, "Trocar papel de parede do notebook",
                "Gostaria de colocar o logo novo da empresa como papel de parede.", tecnico4, cliente4);
        chamado4.setDataAbertura(LocalDate.now().minusDays(9));
        chamado4.setDataFechamento(LocalDate.now().minusDays(8));

        Chamado chamado5 = new Chamado(null, Prioridade.ALTA, Status.ANDAMENTO, "Suspeita de phishing no e-mail",
                "Recebi um e-mail pedindo para confirmar a senha do banco. Cliquei no link antes de perceber.", tecnico, cliente2);
        chamado5.setDataAbertura(LocalDate.now().minusDays(1));

        Chamado chamado6 = new Chamado(null, Prioridade.MEDIA, Status.ENCERRADO, "VPN desconectando",
                "A VPN cai a cada 30 minutos quando trabalho de casa.", tecnico2, cliente3);
        chamado6.setDataAbertura(LocalDate.now().minusDays(12));
        chamado6.setDataFechamento(LocalDate.now().minusDays(9));

        Chamado chamado7 = new Chamado(null, Prioridade.BAIXA, Status.ABERTO, "Instalar fonte no Word",
                "Preciso da fonte Montserrat instalada para os relatórios.", tecnico3, cliente);
        chamado7.setDataAbertura(LocalDate.now().minusDays(3));

        Chamado chamado8 = new Chamado(null, Prioridade.MEDIA, Status.ABERTO, "Sistema de vendas muito lento",
                "As telas do sistema de vendas demoram mais de 20 segundos para abrir desde ontem.", tecnico4, cliente4);
        chamado8.setDataAbertura(LocalDate.now().minusDays(1));

        Chamado chamado9 = new Chamado(null, Prioridade.ALTA, Status.ENCERRADO, "Notebook não liga",
                "Notebook da diretoria não liga e tem apresentação para cliente amanhã.", tecnico, cliente3);
        chamado9.setDataAbertura(LocalDate.now().minusDays(15));
        chamado9.setDataFechamento(LocalDate.now().minusDays(14));

        Chamado chamado10 = new Chamado(null, Prioridade.MEDIA, Status.ENCERRADO, "Acesso ao Teams",
                "Novo colaborador sem acesso ao Teams.", tecnico3, cliente2);
        chamado10.setDataAbertura(LocalDate.now().minusDays(7));
        chamado10.setDataFechamento(LocalDate.now().minusDays(5));

        tecnicoRepository.saveAll(Arrays.asList(tecnico, tecnico2, tecnico3, tecnico4));
        clienteRepository.saveAll(Arrays.asList(cliente, cliente2, cliente3, cliente4));
        chamadoRepository.saveAll(Arrays.asList(chamado, chamado2, chamado3, chamado4, chamado5,
                chamado6, chamado7, chamado8, chamado9, chamado10));
    }
}
