# Sistema Web de Ata do Conselho de Classe Escolar

Sistema web completo para gestão, preenchimento colaborativo por professores e emissão/impressão oficial da **Ata do Conselho de Classe Escolar**, construído com **Next.js (App Router)**, **Tailwind CSS** e **Google Planilhas** como banco de dados em tempo real via **Google Apps Script (Web App)**.

---

## 🎯 Principais Recursos

### 1. Perfis e Autenticação
- **Administrador (Coordenação / Secretaria):** Acesso irrestrito a todos os cadastros, matriz de liberação e emissão de atas consolidadas.
- **Professor (Corpo Docente):** Visualiza apenas as turmas e disciplinas liberadas nominalmente para ele.

### 2. Painel da Coordenação (Cadastros & Liberações)
- **Disciplinas:** Cadastro completo com nome e siglas oficiais solicitadas:
  `ART, BIO, M.AP, E.FI, E.IN, FIL, FIS, GEO, HIS, ING, POR, LIT, MAT, O.TE, P.VI, QUIM, SOC`.
- **Turmas e Alunos:** Cadastro de turmas com importação em lote (cole uma lista de nomes e o sistema numera automaticamente de 1 a N).
- **Professores:** Cadastro de docentes com e-mail institucional e senha de acesso.
- **Controle de Liberação:** Matriz com checkboxes onde a coordenação marca quais combinações de `[Turma + Disciplina + Conselho]` cada professor pode preencher.
- **Configuração de Conselhos:** Criação de novas instâncias de conselho informando Trimestre, Ano, Turma e Data da Reunião.

### 3. Tela de Preenchimento do Professor
- Ao selecionar a turma/disciplina liberada, exibe a lista numerada dos alunos.
- 4 opções de marcação com checkboxes por aluno:
  1. *Dificuldades na aprendizagem*
  2. *Problemas de atitude e indisciplina*
  3. *Irregularidade na frequência*
  4. *Média abaixo de 7,0*
- Botão "Marcar/Desmarcar todos" por coluna para agilizar o trabalho docente.
- Botão de destaque **"Salvar Registros"** que persiste os dados diretamente no Google Planilhas.

### 4. Visualização e Impressão da Ata Consolidada (Padrão Oficial)
- **Cabeçalho Institucional Oficial:** Identificação da Unidade Escolar, título "ATA DO CONSELHO DE CLASSE", Ano Letivo, Trimestre, Turma e Data da Reunião.
- **4 Tabelas Matriciais Completas:** Linhas com número e nome dos alunos; Colunas com as siglas de todas as disciplinas, assinaladas com **"X"** onde houve apontamento.
- **Resumo Automático por Categoria (Texto Corrido):** Agrupamento textual no padrão oficial com nome e siglas entre parênteses:
  - *Estudantes com dificuldades na aprendizagem:* 1. Ana Clara (MAT, FIS); 3. Carlos Eduardo (POR, LIT)...
  - *Problemas de atitude e indisciplina:* ...
  - *Irregularidade na frequência:* ...
  - *Média abaixo de 7,0:* ...
- **Seção "PROFESSORES":** Relação nominal automática de todos os docentes que preencheram a ata com campos para rubrica/assinatura.
- **Estilização para Impressão:** Regras `@media print` no formato A4, eliminando botões e navegação para gerar PDFs impecáveis no navegador (`Ctrl + P`).

---

## 🗄️ Integração com Google Planilhas (Google Apps Script)

O arquivo com o código completo está em `google-apps-script/Code.gs`.

### Passo a Passo para Ativar a Planilha:
1. Abra o [Google Drive](https://drive.google.com) ou acesse [sheets.new](https://sheets.new) para criar uma nova planilha.
2. Acesse **Extensões** > **Apps Script**.
3. Copie o conteúdo de `google-apps-script/Code.gs` e cole no editor.
4. Execute a função **`setupInitialSheets`** uma vez para criar automaticamente as 7 abas formatadas:
   - `Usuarios`
   - `Disciplinas`
   - `Turmas`
   - `Alunos`
   - `Conselhos`
   - `Permissoes`
   - `RegistrosAta`
5. Clique em **Implantar** > **Nova implantação** > Tipo: **App da Web**:
   - **Executar como:** *Eu*
   - **Quem tem acesso:** *Qualquer pessoa*
6. Copie a URL do Web App gerada e cole no arquivo `.env.local`:
   ```env
   GOOGLE_SCRIPT_URL=https://script.google.com/macros/s/SEU_ID/exec
   ```

*(Nota: O sistema conta com uma base de dados mock em memória em `/api/sheets` para que você possa testar imediatamente todas as telas mesmo antes de colar a URL do Google Apps Script).*

---

## 🚀 Como Executar Localmente

### 1. Pré-requisitos
- Node.js versão 18 ou superior instalado na máquina.

### 2. Instalação e Execução
Na pasta do projeto (`ata-conselho-escola`), execute no terminal:

```bash
# 1. Instalar as dependências
npm install

# 2. Iniciar o servidor de desenvolvimento
npm run dev
```

Acesse [http://localhost:3000](http://localhost:3000) no seu navegador.

---

## 🔑 Credenciais Padrão de Demonstração

| Perfil | E-mail | Senha | Acesso |
| :--- | :--- | :--- | :--- |
| **Administrador (Coordenação)** | `admin@escola.com` | `admin` *(ou `admin123` no Sheets)* | Acesso total a cadastros, liberações e atas |
| **Professor (Docente)** | `marcos@escola.com` | `prof` | Visualiza apenas turmas e disciplinas liberadas |
| **Professor (Docente 2)** | `renata@escola.com` | `prof` | Português e Literatura |
