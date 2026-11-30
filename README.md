# TripIA — Planeje. Explore. Viaje.

Plataforma inteligente de planejamento de viagens que utiliza inteligência artificial para auxiliar usuários na criação e organização de roteiros personalizados.

**Projeto Integrador — Desenvolvimento Web, Banco de Dados e Inteligência Artificial**

- **Aplicação em produção:** https://trip-ia.vercel.app
- **Repositório:** https://github.com/luaansoares/TripIA
- **Integrantes:** [Inserir os três integrantes]
- **Instituição:** [Inserir instituição]
- **Curso/Turma:** Bacharelado 3º Noite

---

## 1. Sobre o projeto

O TripIA é uma aplicação web desenvolvida para facilitar o planejamento de viagens. A plataforma reúne recursos de exploração de destinos, criação de roteiros com inteligência artificial, visualização de mapas e gerenciamento de viagens salvas.

A proposta é centralizar informações importantes para que o usuário consiga organizar sua viagem de maneira mais prática.

## 2. Funcionalidades

- Exploração de destinos turísticos.
- Geração de roteiros personalizados com inteligência artificial.
- Informações de origem, destino, datas, viajantes e transporte.
- Visualização de mapas e rotas.
- Organização e gerenciamento de viagens salvas.
- Cadastro e autenticação de usuários.
- Configurações de idioma e aparência.
- Armazenamento persistente das informações no banco de dados.

## 3. Tecnologias utilizadas

| Tecnologia | Utilização |
|---|---|
| Next.js | Framework da aplicação |
| React | Construção da interface |
| TypeScript | Tipagem e segurança do código |
| Tailwind CSS | Estilização |
| PostgreSQL | Banco de dados relacional |
| Neon | Hospedagem do banco de dados |
| Drizzle ORM | Comunicação com o banco |
| Neon Auth | Autenticação |
| APIs de IA | Geração de roteiros |
| Vercel | Hospedagem e publicação |

## 4. Arquitetura

A aplicação utiliza uma arquitetura baseada em Next.js, com interface, rotas de API e integração com serviços externos.

O fluxo principal funciona da seguinte maneira:

1. O usuário interage com a interface.
2. A aplicação envia as informações para as rotas de API.
3. O servidor processa os dados e acessa o banco por meio do Drizzle ORM.
4. Quando necessário, a aplicação realiza chamadas aos serviços de inteligência artificial.
5. Os resultados são apresentados ao usuário e os dados selecionados são armazenados no PostgreSQL.

## 5. Banco de dados

O projeto utiliza PostgreSQL, hospedado na plataforma Neon.

Entre as principais tabelas estão:

- `usuarios`: informações dos usuários.
- `viagens`: dados das viagens cadastradas.
- `configuracoes_usuario`: configurações individuais.
- `preferencias_usuario`: preferências de transporte e interesses.
- `notificacoes_usuario`: preferências de notificações.

As tabelas possuem relacionamentos e chaves estrangeiras para manter a integridade dos dados.

## 6. Inteligência artificial

A inteligência artificial é utilizada para gerar sugestões de roteiros com base nas informações fornecidas pelo usuário.

O usuário informa os dados da viagem, como origem, destino, datas e preferências. A aplicação envia essas informações ao serviço de IA, que retorna uma sugestão de roteiro.

**Observação:** as respostas geradas por inteligência artificial podem apresentar imprecisões. Informações importantes, como preços, horários e condições dos estabelecimentos, devem ser verificadas antes da viagem.

## 7. Como executar o projeto localmente

### Pré-requisitos

- Node.js
- npm
- Git

### Clonar o repositório

```bash
git clone https://github.com/luaansoares/TripIA.git
```

### Entrar na pasta do projeto

```bash
cd TripIA
```

### Instalar as dependências

```bash
npm install
```

### Configurar as variáveis de ambiente

Crie um arquivo `.env.local` na raiz do projeto e configure as variáveis necessárias.

Consulte o arquivo `.env.example` para conhecer os nomes das variáveis utilizadas.

**Não compartilhe nem publique chaves de API, senhas ou credenciais.**

### Executar o servidor de desenvolvimento

```bash
npm run dev
```

Acesse:

http://localhost:3000

## 8. Publicação

O TripIA está publicado na plataforma Vercel.

**Link de acesso:** https://trip-ia.vercel.app

A aplicação utiliza variáveis de ambiente configuradas no ambiente de produção para acessar o banco de dados e os serviços externos.

## 9. Testes e validação

Durante o desenvolvimento, foram realizados testes relacionados a:

- Autenticação e acesso de usuários.
- Cadastro, consulta, atualização e exclusão de viagens.
- Persistência dos dados no banco PostgreSQL.
- Integração com serviços de inteligência artificial.
- Configurações de usuário.
- Compilação de produção com `npm run build`.

## 10. Limitações

- Os roteiros gerados por IA precisam ser conferidos pelo usuário.
- Informações externas, como preços e horários, podem sofrer alterações.
- A disponibilidade de alguns recursos depende dos serviços e APIs integrados.

## 11. Objetivo acadêmico

O TripIA foi desenvolvido como Projeto Integrador, com o objetivo de aplicar conhecimentos de desenvolvimento web, banco de dados relacional, integração com APIs e inteligência artificial em uma aplicação funcional.

O projeto busca demonstrar a integração entre interface, backend, persistência de dados e serviços inteligentes.

---

**TripIA — Planeje. Explore. Viaje.**