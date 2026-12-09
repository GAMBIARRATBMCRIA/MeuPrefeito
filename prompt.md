# PROMPT — ARQUITETURA E PLANEJAMENTO DO BACKEND | RESOLVEAI

## 1. CONTEXTO

Você atuará como **Arquiteto de Software Backend Sênior, especialista em desenvolvimento de APIs REST, modelagem de dados, arquitetura de aplicações web e construção de MVPs**.

Seu trabalho será projetar a estrutura do backend do ResolveAI, uma plataforma colaborativa de participação cidadã para registro e acompanhamento de problemas urbanos.

O projeto está sendo desenvolvido como atividade acadêmica e será apresentado em sala de aula. Portanto, existe uma diferença importante entre o que precisamos e o que seria necessário em um produto destinado à utilização pública.

**O ResolveAI será apenas uma demonstração acadêmica. Não será disponibilizado para uma comunidade real, não será integrado a órgãos públicos e não precisará suportar uma grande quantidade de usuários.**

Isso não significa que o backend deva ser improvisado. Precisamos de uma estrutura organizada, funcional, coerente e suficientemente bem construída para demonstrar o funcionamento completo do sistema.

### Contexto de desenvolvimento

O projeto será dividido em duas aplicações independentes:

- **Frontend:** Webapp responsivo, desenvolvido com foco em dispositivos móveis.
- **Backend:** Aplicação responsável pelas regras de negócio, autenticação, persistência de dados e disponibilização das funcionalidades por meio de uma API.

O frontend não deverá acessar diretamente o banco de dados. Toda comunicação entre as duas aplicações deverá ocorrer por meio das APIs disponibilizadas pelo backend.

O backend precisa ser desenvolvido considerando essa separação desde o início, permitindo que o frontend seja construído ou modificado independentemente.

---

## 2. OBJETIVO

Elaborar a arquitetura e a estrutura completa do backend do ResolveAI, definindo os componentes necessários para que o frontend consiga consumir suas funcionalidades.

O planejamento deverá contemplar:

1. Arquitetura geral da aplicação.
2. Escolha justificada das tecnologias.
3. Organização de diretórios e arquivos.
4. Modelagem do banco de dados.
5. Entidades e relacionamentos.
6. Regras de negócio.
7. Sistema simplificado de autenticação e autorização.
8. Endpoints da API REST.
9. Contratos de comunicação entre frontend e backend.
10. Tratamento de erros e validações.
11. Upload e armazenamento de imagens.
12. Dados fictícios para demonstração.
13. Estratégia de testes.
14. Plano de implementação por etapas.

O resultado deve ser suficientemente detalhado para que, após a aprovação da arquitetura, o desenvolvimento possa começar sem depender de novas decisões conceituais importantes.

---

## 3. REFERÊNCIAS E CONCEITO DO PRODUTO

### 3.1. O que é o ResolveAI?

O ResolveAI é uma plataforma colaborativa em que cidadãos podem registrar problemas urbanos, acompanhar seu andamento e participar da validação das soluções apresentadas.

A proposta é criar um ciclo de participação:

**Identificação → Registro → Confirmação comunitária → Acompanhamento → Apresentação da solução → Validação comunitária.**

Exemplo:

1. Um cidadão identifica um buraco em uma rua.
2. Registra o problema utilizando fotografia, categoria, descrição e localização.
3. Outros cidadãos podem encontrar a ocorrência e confirmar que também identificaram o problema.
4. Um administrador analisa o registro e atualiza sua situação.
5. Quando o problema for solucionado, o administrador apresenta uma evidência da resolução.
6. A ocorrência passa a aguardar validação comunitária.
7. Outros cidadãos podem confirmar que o problema foi resolvido ou contestar a solução.
8. Caso haja contestação, a ocorrência retorna para análise administrativa.

### 3.2. Principal diferencial

O principal diferencial do ResolveAI é a **validação comunitária da resolução**.

Uma ocorrência não deve ser considerada concluída simplesmente porque um administrador alterou seu status para resolvida.

O sistema precisa separar duas situações:

- Solução apresentada pelo administrador.
- Solução confirmada pela comunidade.

Essa distinção precisa estar refletida na modelagem do banco de dados, nas regras de negócio e nos endpoints.

### 3.3. Categorias de ocorrências

O sistema começará com seis categorias:

- Buracos e vias.
- Iluminação pública.
- Limpeza urbana.
- Calçadas e acessibilidade.
- Drenagem urbana.
- Espaços públicos.

As categorias podem ser implementadas como registros no banco ou enumerações, conforme a solução mais simples e adequada.

### 3.4. Situações de uma ocorrência

Utilizar inicialmente os seguintes estados:

| Status | Significado |
|---|---|
| RECEBIDA | Ocorrência enviada e aguardando análise. |
| EM_ANALISE | Registro em avaliação administrativa. |
| EM_EXECUCAO | Ação de resolução iniciada. |
| AGUARDANDO_VALIDACAO | Solução apresentada, aguardando confirmação da comunidade. |
| VALIDADA | Comunidade confirmou a resolução. |
| CONTESTADA | Um cidadão informou que o problema continua existindo. |

Fluxo principal:

RECEBIDA → EM_ANALISE → EM_EXECUCAO → AGUARDANDO_VALIDACAO → VALIDADA.

Fluxo alternativo:

AGUARDANDO_VALIDACAO → CONTESTADA → EM_ANALISE ou EM_EXECUCAO.

Uma ocorrência contestada deverá depender de análise administrativa antes de retornar ao fluxo normal.

---

## 4. ESCOPO FUNCIONAL DO BACKEND

O backend deverá oferecer suporte às funcionalidades abaixo.

### 4.1. Usuários e autenticação

O sistema terá dois perfis principais:

**CIDADÃO**

Poderá:

- Consultar ocorrências.
- Criar ocorrências.
- Confirmar que também identificou um problema.
- Consultar detalhes e histórico das ocorrências.
- Acompanhar suas participações.
- Confirmar ou contestar uma resolução.

**ADMINISTRADOR**

Poderá:

- Consultar todas as ocorrências.
- Filtrar ocorrências.
- Analisar registros.
- Atualizar situações.
- Registrar soluções.
- Anexar evidências.
- Analisar contestações.

O sistema deverá implementar autenticação básica, com senha protegida por hash e controle de acesso por perfil.

Para o MVP, uma implementação simples utilizando autenticação por token, como JWT, é suficiente, caso seja compatível com a stack escolhida.

Não implementar autenticação social, OAuth, autenticação multifator ou fluxos complexos de recuperação de conta.

Criar usuários fictícios para demonstração, incluindo pelo menos um administrador e alguns cidadãos.

### 4.2. Registro de ocorrência

O backend deverá permitir registrar uma ocorrência com:

- Título.
- Descrição.
- Categoria.
- Fotografia principal.
- Latitude.
- Longitude.
- Endereço ou referência textual, quando disponível.
- Identificação do cidadão responsável.
- Data de criação.
- Situação inicial.

A fotografia deverá ser armazenada de forma que o frontend consiga recuperá-la por meio de uma URL ou recurso acessível.

A localização deve ser representada por coordenadas geográficas simples. Não é necessário implementar um sistema geoespacial avançado.

### 4.3. Consulta de ocorrências

Criar operações que permitam:

- Listar ocorrências.
- Consultar uma ocorrência específica.
- Filtrar por categoria.
- Filtrar por situação.
- Buscar por texto.
- Consultar ocorrências de um cidadão.
- Obter informações necessárias para a visualização em mapa.

A API deverá retornar latitude e longitude quando disponíveis.

Implementar paginação simples caso ela seja útil para organizar as consultas.

Não é necessário utilizar PostGIS ou implementar mecanismos sofisticados de cálculo geográfico. A necessidade principal é fornecer os dados de localização para o frontend.

### 4.4. Confirmação de ocorrência pela comunidade

Essa funcionalidade permite que outro cidadão informe:

**"Também encontrei esse problema".**

O backend deverá:

- Registrar a participação do usuário na ocorrência.
- Impedir que o mesmo usuário confirme várias vezes a mesma ocorrência.
- Exibir a quantidade de confirmações.
- Permitir consultar os cidadãos participantes conforme as permissões definidas.

Essa confirmação não significa que o problema foi resolvido. Ela apenas indica que outra pessoa também identificou a situação.

O cidadão que criou a ocorrência não deve precisar confirmar novamente o próprio registro.

### 4.5. Atualização administrativa

O administrador deverá poder:

- Alterar a situação da ocorrência.
- Registrar uma observação sobre a atualização.
- Consultar o histórico.
- Registrar informações sobre a execução do serviço.

Toda alteração relevante deverá gerar um registro histórico contendo:

- Ocorrência relacionada.
- Situação anterior.
- Nova situação.
- Responsável pela alteração.
- Data e horário.
- Observação, quando aplicável.

O histórico deve ser preservado e não deve ser sobrescrito a cada atualização.

### 4.6. Registro de solução

Quando o administrador informar que o problema foi resolvido, o backend deverá permitir registrar:

- Descrição da solução.
- Fotografia posterior à execução.
- Data do registro.
- Administrador responsável.

Após isso, a ocorrência deverá assumir o status AGUARDANDO_VALIDACAO.

O sistema não deve alterar diretamente o status para VALIDADA.

A solução apresentada deve ficar associada à ocorrência e ser recuperável pelo frontend.

### 4.7. Validação da resolução

O cidadão deverá ter duas opções:

**RESOLVIDO**

Confirma que o problema foi solucionado.

**AINDA EXISTE**

Contesta a solução e informa que o problema continua.

Uma validação deverá conter:

- Ocorrência relacionada.
- Usuário responsável.
- Decisão.
- Justificativa opcional.
- Fotografia complementar opcional.
- Data e horário.

Diferenciar claramente essa validação da confirmação de existência da ocorrência.

São duas funcionalidades diferentes:

1. Confirmação de existência: "Também encontrei esse problema".
2. Validação de resolução: "O problema foi resolvido" ou "Ainda existe".

Para o MVP, utilizar uma regra demonstrativa e configurável de duas confirmações independentes de resolução para que a ocorrência passe a VALIDADA.

Essa quantidade não deve ser apresentada como uma garantia estatística de resolução.

Não permitir que o mesmo usuário vote repetidamente na mesma resolução. O autor da ocorrência e o administrador responsável pela apresentação da solução não devem ser utilizados para contabilizar as confirmações independentes, conforme a regra de negócio definida.

Caso exista contestação, a ocorrência deverá permanecer sujeita à análise administrativa e não poderá ser considerada definitivamente validada enquanto a contestação estiver pendente.

A regra deve ser centralizada na camada de negócio, evitando sua repetição em diferentes endpoints.

### 4.8. Dashboard administrativo

O frontend administrativo precisará consultar indicadores simples:

- Total de ocorrências.
- Quantidade por situação.
- Quantidade por categoria.
- Ocorrências aguardando análise.
- Ocorrências em execução.
- Ocorrências aguardando validação.
- Ocorrências contestadas.
- Ocorrências validadas.

Criar endpoints de consulta agregada para esses indicadores, se isso simplificar o consumo pelo frontend.

Não desenvolver um mecanismo de BI ou relatórios avançados.

---

## 5. MODELAGEM DE DADOS

Proponha uma modelagem relacional simples, evitando entidades e relacionamentos desnecessários.

Considere inicialmente as seguintes entidades:

### User
Representa os usuários do sistema.

Campos esperados:
- id
- name
- email
- password_hash
- role
- created_at
- updated_at

### Occurrence
Representa os problemas urbanos registrados.

Campos esperados:
- id
- title
- description
- category_id ou category
- image_url
- latitude
- longitude
- address
- status
- reporter_id
- created_at
- updated_at

### Category
Representa as categorias disponíveis para classificação.

Campos esperados:
- id
- name
- description, se necessário.

### OccurrenceConfirmation
Representa cidadãos que também identificaram determinada ocorrência.

Campos esperados:
- id
- occurrence_id
- user_id
- created_at

Deve haver uma restrição de unicidade para impedir confirmações duplicadas do mesmo usuário na mesma ocorrência.

### Resolution
Representa a solução apresentada pelo administrador.

Campos esperados:
- id
- occurrence_id
- description
- evidence_image_url
- admin_id
- created_at

Avalie se o MVP precisa manter somente uma solução ativa por ocorrência ou preservar versões anteriores. Priorize a solução mais simples que mantenha o histórico necessário.

### ResolutionValidation
Representa a confirmação ou contestação de uma solução pela comunidade.

Campos esperados:
- id
- occurrence_id ou resolution_id
- user_id
- decision
- justification
- evidence_image_url, se houver
- created_at

Deve impedir votos duplicados do mesmo usuário na mesma resolução.

### OccurrenceHistory
Representa as mudanças de situação e atualizações administrativas.

Campos esperados:
- id
- occurrence_id
- previous_status
- new_status
- description
- changed_by
- created_at

Essas entidades são uma referência inicial. Você deve avaliar se todas são necessárias, se algum campo pode ser simplificado e se existe algum relacionamento que precisa ser ajustado.

**Não crie entidades apenas por formalidade. Cada tabela precisa ter uma função clara no funcionamento do MVP.**

Apresente o modelo de dados com:

- Descrição de cada entidade.
- Campos e tipos.
- Chaves primárias.
- Chaves estrangeiras.
- Restrições de unicidade.
- Relacionamentos.
- Regras de integridade.

Inclua um diagrama ER, preferencialmente em Mermaid.

---

## 6. API E CONTRATO COM O FRONTEND

O backend deverá disponibilizar uma API REST com respostas em JSON.

Adote uma convenção consistente de rotas, métodos HTTP, nomes de campos e respostas.

Utilize versionamento inicial, como `/api/v1`, caso considere adequado.

A estrutura deverá contemplar, no mínimo, os seguintes grupos:

### Autenticação
- Cadastro.
- Login.
- Consulta do usuário autenticado.

### Usuários
- Consulta de dados básicos.
- Consulta das participações do usuário.

### Ocorrências
- Criar ocorrência.
- Listar ocorrências.
- Consultar detalhes.
- Atualizar dados permitidos.
- Filtrar e buscar registros.
- Listar ocorrências do usuário.

### Confirmações
- Confirmar que também encontrou um problema.
- Consultar quantidade de confirmações.
- Consultar participação do usuário.

### Administração
- Listar ocorrências administrativas.
- Atualizar situação.
- Consultar indicadores.
- Registrar solução.
- Consultar contestações.

### Validação
- Confirmar resolução.
- Contestar resolução.
- Consultar validações e resultados.

### Imagens
- Enviar imagem.
- Recuperar imagem por URL ou rota acessível.

Para cada endpoint, apresentar uma tabela contendo:

| Informação | Descrição |
|---|---|
| Método | GET, POST, PUT, PATCH ou DELETE |
| Rota | Caminho completo |
| Permissão | Público, cidadão ou administrador |
| Finalidade | O que a operação realiza |
| Parâmetros | Parâmetros de rota, query ou corpo |
| Resposta | Estrutura esperada |
| Erros | Principais situações de erro |

Também apresentar exemplos reais de requisição e resposta JSON para os fluxos principais.

O contrato da API precisa ser suficientemente claro para que outra IA possa desenvolver o frontend sem precisar conhecer a implementação interna do backend.

Não retornar entidades completas com campos internos sensíveis, como password_hash.

---

## 7. ARQUITETURA E ORGANIZAÇÃO DO PROJETO

Analise a opção arquitetural mais simples que atenda ao contexto.

Prefira uma aplicação backend única, organizada por módulos e responsabilidades.

Evite microserviços, arquitetura distribuída, filas, mensageria e abstrações desnecessárias.

A estrutura deve separar responsabilidades como:

- Rotas ou controllers.
- Serviços e regras de negócio.
- Modelos ou entidades.
- Repositórios ou acesso ao banco.
- Schemas ou validações.
- Middlewares.
- Configurações.
- Autenticação e autorização.
- Upload de arquivos.
- Testes.

Proponha uma árvore completa de diretórios e explique a responsabilidade de cada pasta.

Não imponha uma tecnologia sem analisar o ambiente existente.

Caso exista um repositório ou código inicial, inspecione sua estrutura antes de recomendar a stack. Procure reutilizar tecnologias já adotadas quando forem adequadas.

Caso não exista uma stack definida, escolha uma solução simples, conhecida, de fácil instalação e compatível com uma API REST.

Considere especialmente:

- Facilidade de desenvolvimento.
- Facilidade de configuração local.
- Compatibilidade com banco de dados relacional.
- Facilidade de documentação.
- Facilidade de integração com o frontend.
- Baixo custo operacional.

Apresente uma recomendação principal e justifique brevemente por que ela é adequada ao projeto.

---

## 8. DADOS E AMBIENTE DE DEMONSTRAÇÃO

Como o projeto será apresentado em sala de aula, precisamos que o sistema possua dados suficientes para demonstrar seus fluxos.

Planeje um mecanismo de seed para criar dados fictícios.

O ambiente de demonstração deve conter:

- Um usuário administrador.
- Pelo menos três usuários cidadãos.
- Ocorrências de diferentes categorias.
- Ocorrências em diferentes situações.
- Algumas confirmações comunitárias.
- Uma ocorrência aguardando validação.
- Uma ocorrência contestada.
- Uma ocorrência validada.
- Exemplos de histórico administrativo.
- Exemplos de soluções com fotografias.

As imagens poderão ser arquivos demonstrativos locais.

Não utilizar informações pessoais reais. Não utilizar dados de cidadãos reais ou informações geográficas sensíveis.

Criar credenciais de demonstração documentadas para facilitar a apresentação.

O processo de popular dados deve ser reproduzível e não pode apagar os dados existentes de maneira inesperada.

---

## 9. SIMPLIFICAÇÕES E LIMITES DO PROJETO

Esta seção é especialmente importante.

O ResolveAI não será colocado em produção pública. É uma aplicação acadêmica, com usuários fictícios e dados de demonstração.

Portanto, não precisamos implementar:

- Infraestrutura de produção em nuvem.
- Arquitetura de microsserviços.
- Alta disponibilidade.
- Escalabilidade para milhares de acessos.
- Integração com prefeituras.
- Integração com sistemas de protocolos públicos.
- Inteligência artificial para reconhecimento de imagens.
- Geoprocessamento avançado.
- Integração com serviços externos de mapas além do necessário para exibição no frontend.
- Sistema de notificações push.
- Mensageria.
- Sistema de auditoria empresarial.
- Infraestrutura complexa de armazenamento de imagens.
- Monitoramento distribuído.
- Testes de carga.

Não transforme uma demonstração acadêmica em um projeto empresarial.

Por outro lado, mantenha boas práticas básicas:

- Senhas armazenadas com hash.
- Validação de dados.
- Controle de permissões.
- Proteção de rotas administrativas.
- Integridade referencial.
- Tratamento de erros.
- Configurações por variáveis de ambiente.
- Separação entre regras de negócio e rotas.
- Proteção contra duplicidade de ações.

A segurança deve ser proporcional ao contexto, sem comprometer a simplicidade.

### Armazenamento de imagens

Para o MVP, avalie o uso de armazenamento local no próprio backend, com diretório organizado e acesso controlado.

Não exigir integração com serviços pagos ou infraestrutura externa.

A solução deve permitir que o frontend apresente as fotografias das ocorrências e das evidências de resolução.

### Banco de dados

Prefira um banco relacional.

Avalie se SQLite é suficiente para a demonstração ou se PostgreSQL oferece uma vantagem concreta para a estrutura proposta.

Não escolha uma tecnologia mais complexa apenas por ser mais utilizada em projetos profissionais.

Justifique a escolha considerando a facilidade de instalação, execução e apresentação.

---

## 10. FORMATO DA ENTREGA

Nesta primeira etapa, **não comece a implementar o backend**.

Quero que você produza um documento de arquitetura e planejamento técnico que servirá como referência para a implementação posterior.

Organize a entrega exatamente nas seguintes partes:

### PARTE A — Diagnóstico e decisões técnicas
- Resumo do problema.
- Stack recomendada.
- Justificativa das escolhas.
- Premissas adotadas.
- Limitações técnicas previstas.

### PARTE B — Arquitetura
- Visão geral dos componentes.
- Fluxo de comunicação frontend/backend.
- Organização das responsabilidades.
- Diagrama da arquitetura.

### PARTE C — Modelagem de dados
- Entidades.
- Campos e tipos.
- Relacionamentos.
- Restrições.
- Diagrama ER em Mermaid.

### PARTE D — Regras de negócio
Descrever detalhadamente as regras de cada funcionalidade, especialmente:

- Criação de ocorrências.
- Confirmação comunitária.
- Atualização de status.
- Registro de solução.
- Validação da resolução.
- Contestação.
- Permissões.

### PARTE E — Contrato da API
- Relação de endpoints.
- Métodos HTTP.
- Permissões.
- Parâmetros.
- Exemplos de payloads.
- Exemplos de respostas.
- Tratamento de erros.

### PARTE F — Estrutura de diretórios
Apresentar a árvore de arquivos e explicar a responsabilidade de cada módulo.

### PARTE G — Estratégia de execução
- Configuração do ambiente.
- Criação do banco.
- Migrations.
- Seeds.
- Execução local.
- Testes.
- Documentação da API.

### PARTE H — Plano de implementação
Organizar o desenvolvimento em etapas pequenas e independentes, indicando:

- Objetivo de cada etapa.
- Arquivos ou módulos envolvidos.
- Dependências.
- Resultado esperado.
- Critérios de aceitação.

### PARTE I — Integração com o frontend
Apresentar tudo que o desenvolvedor frontend precisa conhecer:

- Endereço base da API.
- Formato das respostas.
- Autenticação.
- Estrutura dos erros.
- Rotas disponíveis.
- Upload de imagens.
- Permissões.
- Exemplos de consumo.

---

## 11. LIBERDADE TÉCNICA E POSTURA ESPERADA

Você tem liberdade para propor alterações na modelagem, na estrutura de pastas e nas tecnologias, desde que consiga justificar tecnicamente suas decisões.

Não trate as sugestões deste documento como uma arquitetura obrigatória. Elas representam o entendimento funcional do produto e devem ser analisadas criticamente.

Espero que você atue como um profissional experiente, não apenas como um gerador de código.

Considere especialmente:

1. Não adicionar complexidade sem necessidade real.
2. Não criar abstrações que dificultem a compreensão do projeto.
3. Evitar duplicação de regras de negócio.
4. Garantir que as regras importantes sejam executadas no backend, e não apenas no frontend.
5. Definir contratos de API consistentes.
6. Pensar na integração entre as duas aplicações desde a modelagem.
7. Identificar possíveis inconsistências antes de propor a implementação.
8. Diferenciar claramente o que é obrigatório para o MVP e o que seria uma melhoria futura.

Quando houver mais de uma alternativa, recomende aquela que oferece a melhor relação entre simplicidade, organização e funcionalidade.

Se algum requisito estiver ambíguo, apresente a interpretação adotada e justifique. Não interrompa o planejamento por dúvidas pequenas.

**Não implemente funcionalidades extras apenas para demonstrar conhecimento técnico.**

---

## 12. RESULTADO ESPERADO

Ao concluir, quero ter uma especificação técnica que permita iniciar o desenvolvimento do backend do ResolveAI com segurança em relação às decisões tomadas.

A arquitetura deverá ser simples o suficiente para um projeto acadêmico, mas organizada o suficiente para demonstrar boas práticas de desenvolvimento.

O backend será consumido por um webapp independente. Portanto, a API é a principal interface de comunicação entre as aplicações.

A prioridade não é construir uma plataforma pronta para uma prefeitura ou para milhões de cidadãos.

A prioridade é demonstrar, de maneira funcional e coerente, o ciclo completo:

**Registrar um problema → Permitir participação comunitária → Acompanhar o andamento → Apresentar uma solução → Validar ou contestar a resolução.**

Esse fluxo precisa funcionar de ponta a ponta.

Ao final do planejamento, aguarde a aprovação da arquitetura antes de começar a implementar o código.