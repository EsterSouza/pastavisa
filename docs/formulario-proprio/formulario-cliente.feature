# language: pt
# Formulário da Pasta Personalizada (PV-037): tudo o que pode acontecer com a cliente.
# Base: diagnóstico das 10 pastas (respostas vagas, terceirizados em branco, rascunho perdido,
# demora para preencher), decisões da Ester até 03/12/2026 e o código atual.
# Marcação: @ok = coberto hoje · @furo = falha ou buraco · @ajustado = corrigido em 03/12.
# Furo que ainda depende da Ester: variáveis do InspecVISA na Vercel de produção.

Funcionalidade: Abrir o formulário pelo link

  @ok
  Cenário: Cliente abre o link pela primeira vez
    Dado que a venda gerou um link válido
    Quando a cliente abre o link
    Então vê "Olá, <nome>" com a versão da pasta que comprou
    E começa na etapa 1

  @ok
  Cenário: Cliente volta depois, em outro aparelho
    Dado que a cliente preencheu metade no celular
    Quando abre o mesmo link no computador
    Então as respostas e a etapa em que parou estão lá

  @ok
  Cenário: Link vencido ou trocado
    Quando a cliente abre um link vencido
    Então vê "Este link não abre mais" com o WhatsApp para pedir outro

  @ok
  Cenário: Produção já começou
    Dado que a Ester travou o formulário
    Quando a cliente abre o link
    Então vê que não pode mais alterar e o contato para correções

  @ajustado
  Cenário: Cliente abre o link em dois aparelhos ao mesmo tempo
    Dado que o link está aberto no celular e no computador
    Quando ela muda uma resposta em cada um
    Então o segundo a gravar vê "Este formulário foi alterado em outra aba ou aparelho"
    E para de gravar até ela recarregar a página

Funcionalidade: Salvamento automático

  @ajustado
  Cenário: Salvar e continuar depois
    Quando clica em "Salvar e continuar depois" (no celular, "Salvar e sair")
    Então vê "Suas respostas estão salvas" e pode copiar o link

  @ok
  Cenário: Salva sozinho enquanto ela escreve
    Quando a cliente altera qualquer resposta
    Então em menos de 1 segundo aparece "Salvo às HH:MM"

  @ajustado
  Cenário: Internet cai no meio
    Dado que a cliente está sem internet
    Quando altera uma resposta
    Então vê que não salvou e que as respostas continuam na tela
    E quando a internet volta, salva sozinho sem ela precisar mexer

  @ok
  Cenário: Fecha a aba logo depois de digitar
    Quando a cliente fecha a aba antes do salvamento
    Então o último trecho é enviado ao fechar

Funcionalidade: Cadastro

  @ok
  Cenário: CNPJ encontrado
    Quando digita um CNPJ válido e clica em Buscar
    Então aparecem razão social, nome fantasia, endereço, atividade e sócios da Receita Federal

  @ok
  Cenário: BrasilAPI falha na primeira tentativa
    Quando a primeira consulta falha
    Então a tela tenta de novo sozinha antes de avisar

  @ajustado
  Cenário: CNPJ com número errado
    Quando digita um CNPJ cujo dígito verificador não confere
    Então vê "Este CNPJ não existe. Confira os números." sem consultar a Receita

  @ajustado
  Cenário: CNPJ baixado, suspenso ou inapto
    Quando a Receita devolve situação diferente de ATIVA
    Então vê a situação cadastral em destaque
    E a Ester recebe o aviso interno

  @ajustado
  Cenário: Busca o CNPJ e não confirma os dados
    Dado que os dados da Receita apareceram
    Quando segue sem responder "Esses dados estão certos?"
    Então a pendência "Falta confirmar os dados da Receita Federal." aparece no envio

  @ok
  Cenário: Ainda não tem CNPJ
    Quando marca "Ainda não tenho CNPJ"
    Então digita nome do negócio e endereço
    E a Ester recebe o aviso interno da situação cadastral

  @ok
  Cenário: Espaço em obra
    Quando responde "Ainda não, está em obra ou vai abrir"
    Então a etapa de fotos pede o projeto no lugar das fotos

Funcionalidade: Quem atende

  @ok
  Cenário: Trabalha sozinha
    Quando escolhe "Sou a profissional e trabalho sozinha"
    Então não precisa dizer quem faz cada serviço

  @ajustado
  Cenário: Diz que tem equipe e não cadastra ninguém
    Quando escolhe "tenho equipe" ou "sou a administradora" e não adiciona pessoas
    Então a pendência "Falta cadastrar quem atende." aparece no envio

  @ajustado
  Cenário: Adiciona uma pessoa e deixa sem nome
    Quando adiciona uma pessoa e não escreve o nome
    Então a pendência "Falta o nome de uma pessoa da equipe." aparece no envio

  @ajustado
  Cenário: Parceira PJ sem CNPJ
    Então o envio trava pedindo o CNPJ da parceira
    Mas se ela marca "Não tenho essa informação", envia e a Ester recebe o aviso

  @ajustado
  Cenário: Pessoa da equipe sem número do conselho
    Então o envio trava pedindo o número e a UF
    Mas "Não tenho essa informação" libera

  @ok
  Cenário: Esteticista em serviço de saúde
    Então só a Ester vê o aviso de competência

Funcionalidade: Aparelhos

  @ok
  Cenário: Acha o aparelho na lista da Anvisa
    Quando digita "ultraformer"
    Então a lista mostra nome, registro, empresa e situação
    E ao escolher, o aparelho entra com o registro

  @ok
  Cenário: Registro inválido na Anvisa
    Quando escolhe um aparelho com registro inválido
    Então vê o aviso de que vamos conferir no planejamento

  @ok
  Cenário: Não acha na lista
    Quando escolhe "Adicionar como está"
    Então o aparelho entra com o nome que ela digitou

  @ok
  Cenário: Não sabe nome nem registro
    Quando clica em "Não sei o nome nem o registro"
    Então envia a foto da etiqueta

  @ajustado
  Cenário: Não usa aparelhos
    Quando marca "Não uso aparelhos"
    Então a busca some e nada fica pendente
    Mas se não marca e não cadastra nenhum
    Então a pendência "Falta cadastrar os aparelhos ou marcar que não usa." aparece no envio

  @ajustado
  Cenário: Aparelho alugado
    Quando marca "Este aparelho é alugado"
    Então informa a empresa que aluga ou marca "Não tenho essa informação"

  @ajustado
  Cenário: Cadastra o mesmo aparelho duas vezes
    Quando escolhe o mesmo registro duas vezes
    Então vê "Este aparelho já está na lista" e ele não entra de novo

  @furo
  Cenário: Base da Anvisa fora do ar
    Então a lista avisa e oferece "Adicionar como está"
    Mas as variáveis do InspecVISA ainda não estão na Vercel de produção

Funcionalidade: Serviços

  @ok
  Cenário: Escolhe o serviço da lista
    Quando digita "toxina" e escolhe "Toxina botulínica"
    Então marca a região e, se quiser, detalha

  @ok
  Cenário: Escreve um termo vago
    Quando escreve "injetáveis", "laser", "peeling", "cílios" ou "harmonização"
    Então a pendência pede qual técnica ela usa

  @ajustado
  Cenário: Escreve um termo vago com mais palavras
    Quando escreve "injetáveis faciais", "harmonização facial" ou "procedimentos estéticos"
    Então vê na hora que é muito geral e o envio trava até escrever quais procedimentos faz
    Mas "laser de luz pulsada" e "vapor de ozônio" passam

  @ajustado
  Cenário: Escreve vários serviços num campo só
    Quando escreve "toxina, preenchimento etc"
    Então vê "Cadastre um serviço por vez."

  @ok
  Cenário: Serviço de ozônio por via injetável
    Então aparece o aviso da Nota Técnica Anvisa nº 41/2026

  @ajustado
  Cenário: Salão de beleza digita serviço de saúde
    Dado que a atividade é Salão/Estúdio de embelezamento
    Quando digita um serviço de saúde que não aparece na lista dela
    Então a Ester recebe o aviso interno

  @ajustado
  Cenário: Usa aparelho e não liga a nenhum serviço
    Então o aparelho mostra "Na etapa Serviços, escolha este aparelho no serviço em que você usa."
    E o envio trava com o link "Ir para Serviços"

  @ajustado
  Cenário: Lista de serviços no iPhone
    Quando digita o serviço no Safari do iPhone
    Então aparece a nossa lista, igual à dos aparelhos, sem depender de acento

Funcionalidade: Seu espaço

  @ok
  Cenário: Marca os ambientes e o DML
    Quando marca os ambientes que existem
    Então informa se tem DML e onde ficam os produtos de limpeza quando não tem

  @ok
  Cenário: Resíduos em "Outro"
    Quando escolhe "Outro"
    Então descreve como faz

  @ajustado
  Cenário: Sem empresa de coleta de resíduos
    Dado que a atividade não é embelezamento
    Então o envio trava pedindo nome e CNPJ da coleta, ou "Não tenho essa informação"

  @ajustado
  Cenário: Terceirizados em branco
    Então dedetização e limpeza da caixa d'água aparecem sempre, sem botão de remover
    E cada uma pede nome e CNPJ, ou "Não tenho essa informação"

  @ajustado
  Cenário: CNPJ digitado não existe
    Então vê na hora "Este CNPJ não existe. Confira os números." e o envio trava

Funcionalidade: Fotos e logo

  @ok
  Cenário: Envia várias fotos de uma vez, em qualquer ordem
    Então cada foto sobe e aparece em miniatura

  @ok
  Cenário: Foto grande do celular
    Quando a foto passa de 4 MB
    Então sobe direto para o armazenamento

  @ajustado
  Cenário: Manda uma foto errada
    Então cada arquivo enviado tem o botão "Apagar"

  @ajustado
  Cenário: 20 fotos pelo 4G
    Então cada foto é reduzida no celular (até 2400 px) antes de subir

  @ajustado
  Cenário: Não tem logo
    Quando marca "Ainda não tenho logo"
    Então pode enviar o formulário
    E a Ester recebe o aviso interno

Funcionalidade: Termos e assinatura

  @ok
  Cenário: Assina para aceitar
    Quando assina no quadro
    Então "Li e concordo" é marcado sozinho

  @ok
  Cenário: Desmarca o aceite depois de assinar
    Então o envio fica travado até marcar de novo

  @ajustado
  Cenário: Não responde a autorização de uso
    Então o envio trava até marcar "Autorizo" ou "Não autorizo"

Funcionalidade: Envio

  @ajustado
  Cenário: Falta algo
    Então o botão de envio fica desativado e a lista mostra o que falta em vermelho
    E cada item tem o link para a etapa

  @ajustado
  Cenário: Pendência é da cliente, não da Ester
    Então tudo o que falta trava o envio
    E a Ester só recebe avisos internos: "Não tenho essa informação", CNPJ irregular, serviço fora da lista, ozônio

  @ajustado
  Cenário: Altera depois de enviar
    Dado que a cliente já enviou
    Quando altera qualquer resposta
    Então vê no topo de todas as etapas que precisa enviar de novo
