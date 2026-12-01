🌍 TripIA — Planejamento Inteligente de Viagens

Planeje. Explore. Viaje.

O TripIA é uma plataforma inteligente de planejamento de viagens que utiliza Inteligência Artificial para auxiliar usuários na criação de roteiros personalizados, exploração de destinos e organização de viagens.

A aplicação reúne recursos de inteligência artificial, mapas interativos, gerenciamento de viagens e estimativas de custos em uma única plataforma, proporcionando uma experiência prática, dinâmica e personalizada.

🚀 Acesse o projeto

🌐 Aplicação em produção: https://trip-ia.vercel.app/login

📸 Sobre o projeto

O TripIA foi desenvolvido como projeto acadêmico, com o objetivo de aplicar conhecimentos de desenvolvimento web, integração de APIs, banco de dados, inteligência artificial e experiência do usuário (UX/UI).

A plataforma permite que o usuário organize suas viagens, explore novos destinos e receba sugestões personalizadas por meio de inteligência artificial.

✨ Funcionalidades

🔐 Autenticação e gerenciamento de usuários

- Cadastro de usuários.
- Login e autenticação.
- Gerenciamento de informações da conta.
- Configurações de perfil e preferências.
- Personalização de aparência e notificações.

🧠 Planejamento inteligente com IA

- Geração automatizada de roteiros de viagem.
- Sugestões personalizadas conforme as preferências do usuário.
- Organização de atividades e pontos turísticos.
- Recomendações de locais para visitar.
- Possibilidade de refazer ou salvar os roteiros gerados.

🗺️ Exploração e mapas

- Exploração de destinos turísticos.
- Mapas interativos.
- Visualização de locais e pontos de interesse.
- Identificação de distâncias e rotas.
- Integração com serviços externos de geolocalização.

✈️ Gerenciamento de viagens

- Salvamento de viagens.
- Listagem de viagens cadastradas.
- Visualização dos detalhes de cada viagem.
- Edição e exclusão de viagens.
- Organização dos roteiros salvos.

💰 Planejamento de custos

- Estimativas de gastos da viagem.
- Organização de despesas.
- Cálculo de custos relacionados ao deslocamento.
- Apoio ao planejamento financeiro.

🛠️ Tecnologias utilizadas

O TripIA utiliza tecnologias modernas para desenvolvimento de aplicações web, gerenciamento de dados e integração com serviços externos.

Tecnologia| Utilização
Next.js 16| Framework principal da aplicação
React| Construção das interfaces
TypeScript| Tipagem e segurança do código
Tailwind CSS| Estilização e responsividade
Node.js| Ambiente de execução
Neon PostgreSQL| Banco de dados relacional
Drizzle ORM| Comunicação e gerenciamento do banco
Neon Auth| Autenticação de usuários
Google Gemini| Inteligência artificial para geração de conteúdo
Groq| Integração com modelos de IA
Geoapify| Geolocalização e serviços de mapas
Leaflet| Mapas interativos
Vercel| Hospedagem e publicação

🏗️ Arquitetura da aplicação

O projeto utiliza a arquitetura do Next.js com App Router, organizando a aplicação em diferentes camadas.

Frontend:

- Componentes React.
- Páginas e layouts.
- Interfaces responsivas.
- Gerenciamento de estados e interações.

Backend:

- Route Handlers e APIs do Next.js.
- Processamento de requisições.
- Integração com serviços externos.
- Regras de negócio.
- Comunicação com o banco de dados.

Banco de dados:

- PostgreSQL hospedado na Neon.
- Drizzle ORM para consultas e operações.
- Gerenciamento de usuários, viagens, preferências, configurações e notificações.

Inteligência Artificial:

- Integração com modelos de linguagem.
- Processamento das informações fornecidas pelo usuário.
- Geração de roteiros personalizados.

📂 Estrutura do projeto

tripia/
│
├── public/
│   └── assets/
│
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── destinos/
│   │   │   ├── roteiros/
│   │   │   ├── viagens/
│   │   │   └── configuracoes/
│   │   │
│   │   ├── explorar/
│   │   ├── roteiros/
│   │   ├── mapa/
│   │   ├── viagens/
│   │   ├── favoritos/
│   │   ├── login/
│   │   └── cadastro/
│   │
│   ├── components/
│   │   ├── layout/
│   │   └── ...
│   │
│   └── lib/
│       └── ...
│
├── drizzle/
│
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md

Observação: estrutura simplificada para representar a organização principal da aplicação.

⚙️ Como executar o projeto localmente

1. Pré-requisitos

Antes de começar, instale:

- "Node.js" (https://nodejs.org/)
- "Git" (https://git-scm.com/)
- Um editor de código, como "Visual Studio Code" (https://code.visualstudio.com/).

2. Clonar o repositório

git clone URL_DO_REPOSITORIO

3. Acessar a pasta

cd tripia

4. Instalar as dependências

npm install

5. Configurar as variáveis de ambiente

Crie um arquivo ".env.local" na raiz do projeto e configure as credenciais necessárias para os serviços utilizados.

Consulte o arquivo ".env.example", caso disponível, para identificar as variáveis obrigatórias.

Importante: nunca compartilhe ou publique chaves de API, credenciais ou informações de conexão com o banco de dados.

6. Executar a aplicação

npm run dev

7. Acessar no navegador

http://localhost:3000

🌐 Publicação

A aplicação está hospedada na plataforma Vercel, permitindo seu acesso pela internet.

Link oficial: https://trip-ia.vercel.app/login

🎯 Objetivo acadêmico

O TripIA foi desenvolvido com o propósito de colocar em prática conceitos de desenvolvimento Full Stack, incluindo:

- Desenvolvimento de interfaces modernas e responsivas.
- Construção de aplicações utilizando Next.js e React.
- Desenvolvimento de APIs e lógica de backend.
- Modelagem e gerenciamento de banco de dados relacional.
- Integração com APIs de terceiros.
- Aplicação de Inteligência Artificial.
- Experiência do usuário e acessibilidade.
- Versionamento e organização de código com Git.

👨‍💻 Desenvolvedor

Projeto desenvolvido como trabalho acadêmico, integrando conhecimentos de programação, tecnologia e inteligência artificial.

TripIA — Planeje. Explore. Viaje. 🌎
