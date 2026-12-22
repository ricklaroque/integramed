# IntegraMed

Sistema web para clínicas e hospitais, feito em grupo como projeto acadêmico em 2025. Médicos e recepcionistas entram com seu usuário e cuidam dos pacientes, das consultas e do histórico de atendimento.

## O que faz

- Login com telas diferentes para médicos e recepcionistas.
- Cadastro, lista e detalhes de pacientes.
- Agendamento de consultas e calendário.
- Diagnóstico e histórico de consultas por paciente.

## Tecnologias

- **Front-end:** React, TypeScript, Vite, Tailwind CSS, React Router e React Hook Form
- **API:** Node.js, Express, Prisma, PostgreSQL, JWT e bcrypt

## Equipe

Adriel, Derick, Henrique, Klaus e Wesley.

Henrique Laroque trabalhou no front-end e no back-end, principalmente na integração entre os dois.

## Como rodar

Você precisa do Node.js e de um banco PostgreSQL vazio.

### API

```bash
cd Back-end
npm install
```

Crie o arquivo `Back-end/.env`:

```env
DATABASE_URL="postgresql://usuario:senha@localhost:5432/integramed"
JWT_KEY="uma-chave-secreta"
```

Crie as tabelas, um usuário para o primeiro acesso e inicie a API:

```bash
npx prisma db push
npx ts-node scripts/createUser.ts recepcao sua-senha RECEPCIONISTA "Nome da pessoa"
npm run dev
```

A API abre em `http://localhost:3000`.

### Front-end

Em outro terminal:

```bash
cd Front-end
npm install
npm run dev
```

Abra `http://localhost:5173`. Para usar uma API em outro endereço, defina `VITE_API_URL`.

## Limitações conhecidas

- A API gera o token no login e o front o envia, mas as rotas ainda não conferem esse token. Por isso, o projeto não deve ser usado com dados reais.
- As telas de administração estão incompletas: o perfil de administrador saiu do banco de dados durante o projeto.
