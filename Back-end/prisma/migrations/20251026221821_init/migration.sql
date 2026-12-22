-- CreateEnum
CREATE TYPE "Genero" AS ENUM ('MASCULINO', 'FEMININO', 'OUTRO');

-- CreateEnum
CREATE TYPE "TipoUsuario" AS ENUM ('ADMIN', 'MEDICO', 'PACIENTE');

-- CreateTable
CREATE TABLE "Paciente" (
    "id_paciente" SERIAL NOT NULL,
    "nome" VARCHAR(50) NOT NULL,
    "data_nasc" TIMESTAMP(3) NOT NULL,
    "cpf" VARCHAR(11) NOT NULL,
    "genero" VARCHAR(10) NOT NULL,
    "endereco" VARCHAR(100) NOT NULL,
    "telefone" VARCHAR(15) NOT NULL,
    "email" VARCHAR(100) NOT NULL,

    CONSTRAINT "Paciente_pkey" PRIMARY KEY ("id_paciente")
);

-- CreateTable
CREATE TABLE "Medico" (
    "id_medico" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "crm" VARCHAR(15) NOT NULL,
    "especialidade" VARCHAR(50) NOT NULL,
    "contato" VARCHAR(30) NOT NULL,
    "hospital_id" INTEGER NOT NULL,

    CONSTRAINT "Medico_pkey" PRIMARY KEY ("id_medico")
);

-- CreateTable
CREATE TABLE "Hospital" (
    "id_hospital" SERIAL NOT NULL,
    "nome" VARCHAR(100) NOT NULL,
    "CNPJ" VARCHAR(14) NOT NULL,
    "endereco" VARCHAR(100) NOT NULL,
    "contato" VARCHAR(30) NOT NULL,

    CONSTRAINT "Hospital_pkey" PRIMARY KEY ("id_hospital")
);

-- CreateTable
CREATE TABLE "Prontuario" (
    "id_prontuario" SERIAL NOT NULL,
    "data_abertura" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "observacoes_gerais" VARCHAR(500) NOT NULL,
    "id_paciente" INTEGER NOT NULL,

    CONSTRAINT "Prontuario_pkey" PRIMARY KEY ("id_prontuario")
);

-- CreateTable
CREATE TABLE "Consulta" (
    "id_consulta" SERIAL NOT NULL,
    "data_consulta" TIMESTAMP(3) NOT NULL,
    "motivo" VARCHAR(255) NOT NULL,
    "diagnostico" VARCHAR(255) NOT NULL,
    "receita" VARCHAR(255) NOT NULL,
    "id_paciente" INTEGER NOT NULL,
    "id_medico" INTEGER NOT NULL,

    CONSTRAINT "Consulta_pkey" PRIMARY KEY ("id_consulta")
);

-- CreateTable
CREATE TABLE "Exame" (
    "id_exame" SERIAL NOT NULL,
    "tipo_exame" VARCHAR(100) NOT NULL,
    "resultado" VARCHAR(255) NOT NULL,
    "data_exame" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "id_consulta" INTEGER NOT NULL,

    CONSTRAINT "Exame_pkey" PRIMARY KEY ("id_exame")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id_usuario" SERIAL NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "password" VARCHAR(255) NOT NULL,
    "tipo" "TipoUsuario" NOT NULL,
    "referencia_id" INTEGER NOT NULL,
    "hospital_id" INTEGER,
    "medico_id" INTEGER,
    "paciente_id" INTEGER,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id_usuario")
);

-- CreateIndex
CREATE UNIQUE INDEX "Paciente_cpf_key" ON "Paciente"("cpf");

-- CreateIndex
CREATE UNIQUE INDEX "Paciente_email_key" ON "Paciente"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Medico_crm_key" ON "Medico"("crm");

-- CreateIndex
CREATE UNIQUE INDEX "Hospital_CNPJ_key" ON "Hospital"("CNPJ");

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_username_key" ON "Usuario"("username");

-- AddForeignKey
ALTER TABLE "Medico" ADD CONSTRAINT "Medico_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "Hospital"("id_hospital") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prontuario" ADD CONSTRAINT "Prontuario_id_paciente_fkey" FOREIGN KEY ("id_paciente") REFERENCES "Paciente"("id_paciente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consulta" ADD CONSTRAINT "Consulta_id_paciente_fkey" FOREIGN KEY ("id_paciente") REFERENCES "Paciente"("id_paciente") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Consulta" ADD CONSTRAINT "Consulta_id_medico_fkey" FOREIGN KEY ("id_medico") REFERENCES "Medico"("id_medico") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Exame" ADD CONSTRAINT "Exame_id_consulta_fkey" FOREIGN KEY ("id_consulta") REFERENCES "Consulta"("id_consulta") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_hospital_id_fkey" FOREIGN KEY ("hospital_id") REFERENCES "Hospital"("id_hospital") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_medico_id_fkey" FOREIGN KEY ("medico_id") REFERENCES "Medico"("id_medico") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_paciente_id_fkey" FOREIGN KEY ("paciente_id") REFERENCES "Paciente"("id_paciente") ON DELETE SET NULL ON UPDATE CASCADE;
