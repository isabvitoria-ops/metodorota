import type { EstadoDoTermo, PedidoLgpd } from "@/central/types";
import type { CategoriaReceita, NumerosDaReceita, Receita, ReceitaParaSalvar } from "@/central/types/receita";
import type { FotoDoFeed, Notificacao, TipoDeNotificacao } from "@/central/types/notificacao";
import type { PrazoDoCheckin } from "@/central/types/questionario";
import type { ResumoPreRetorno } from "@/central/types/resumoPreRetorno";
import type { EntradaDaBase, MedicamentoDaPaciente } from "@/central/types/medicamentos";
import type { MarcaDoOi, PacienteQueEsfriou } from "@/central/types/quemEsfriou";
import type { DadosDoRelatorio, RelatorioGuardado } from "@/central/types/relatorioMedico";
import type { ItemDaLixeira, TipoNaLixeira } from "@/central/types/lixeira";
import type { PassoDoTour } from "@/central/types/tour";
import type { ConsultaNaAgenda, EventoAgenda, EventoParaSalvar, Repeticao, TipoDeEvento } from "@/central/types/agenda";
import { TERMO_PADRAO } from "./sementes/termo";
import type {
  MesDaMinhaEvolucao,
  MesDoHistorico,
  AcaoAdmin,
  Alimento,
  AlimentoDoMaterial,
  CategoriaComerFora,
  Configuracoes,
  DesafioAdmin,
  Equivalencia,
  EventoHistorico,
  Favorito,
  Guia,
  IndicacaoPendente,
  MarcadorDoAlimento,
  MeuDesafio,
  NovoPaciente,
  NovoRegistroDeReintroducao,
  Paciente,
  PainelDoDesafio,
  Plano,
  OpcoesDoRecomeco,
  RastreioAnterior,
  Reintroducao,
  ResumoIndicacao,
  StatusReintroducao,
  LinhaDoRankingGeral,
} from "@/central/types";
import type {
  Questionario,
  PerguntaQuestionario,
  PeriodicidadeQuestionario,
  MeuQuestionario,
  RespostaEnviada,
  QuestionarioDoPaciente,
  EixoCheckin,
  AlertaPendente,
  CheckinPendente,
  CheckinRespondido,
  PacienteLembreteRetorno,
} from "@/central/types/questionario";
import type { Fase, MudancaDeFase, MinhaFase } from "@/central/types/fase";
import type {
  Exame,
  EspacoDosExames,
  GrupoDeMarcadores,
  MarcadorExame,
  MarcadorParaSalvar,
  PontoEvolucao,
} from "@/central/types/exame";
import { caminhoDoExame, porQueNaoServe, tipoPelaExtensao } from "@/central/utils/exames";
import type {
  FonteDoCerebro,
  SugestaoDoCerebro,
  TrechoCitado,
} from "@/central/types/cerebro";
import { caminhoDoPdf, porQueNaoServe as porQueNaoServeCerebro } from "@/central/utils/cerebroDoNutri";
import type {
  PainelFinanceiro,
  ValorDoPaciente,
  Balanco,
  FormaDePagamento,
  Recebimento,
  Cobranca,
  SituacaoCobranca,
  StatusCobranca,
} from "@/central/types/financeiro";
import type { Consulta, ConsultaParaSalvar } from "@/central/types/consulta";
import type { MetricasDeAcompanhamento } from "@/central/types/financeiro";
import type { FotoDoDiario, RefeicaoDoDiario } from "@/central/types/diarioDeFotos";
import type { MensagemDaRefeicao, ResumoDaConversa } from "@/central/types/conversaDaRefeicao";
import { caminhoDaFoto } from "@/central/utils/diarioDeFotos";
import type { Meta, MetaParaSalvar, StatusDaMeta } from "@/central/types/meta";
import type { OQueMudou } from "@/central/types/oQueMudou";
import type { PanoramaDoPaciente } from "@/central/types/panorama";
import type {
  CardioSessao,
  MetaSemanal,
  PermissaoDeTreino,
  TipoDeMeta,
  ExercicioParaSalvar,
  SerieParaSalvar,
  SessaoDeTreino,
  Treino,
} from "@/central/types/treino";
import type {
  AvaliacaoFisica,
  ConteudoProtocolo,
  DadosAvaliacao,
  FichaProtocolo,
  GrupoDoProtocolo,
  MinhaAvaliacao,
  Protocolo,
  ResumoProtocolo,
} from "@/central/types/protocolo";
import { CONTEUDO_VAZIO } from "@/central/types/protocolo";
import { semanaDoDesafio, situacaoDoDesafio, totalDeSemanas } from "@/central/utils/desafio";
import type { MinhaHidratacao, RegistroHidratacao, DiaHidratacao } from "@/central/types/hidratacao";
import type { AlimentoRestrito, RestricaoAlimentar } from "@/central/types/restricao";
import { exigirSupabase } from "@/central/supabase/cliente";
import { numeroDeTexto } from "@/central/utils/numero";
import { urlDaRota } from "@/central/utils/enderecos";
import {
  paraAlimento,
  paraCategoriaComerFora,
  paraConfiguracoes,
  paraEquivalencia,
  paraEvento,
  paraGrupo,
  paraGuia,
  paraPaciente,
  paraPlano,
  paraUnidade,
  numero,
  texto,
  textoOuNulo,
  paraQuestionario,
  paraMeuQuestionario,
  paraQuestionarioDoPaciente,
  type Linha,
} from "./mapeadores";
import type { CamposDoDiario, DiaDoDiarioDeViagem, FichaDeViagem, GuiaDeViagem } from "@/central/types/viagem";
import { normalizarGuia } from "@/central/utils/guiaViagem";
import type { AlimentoDaNutri, AlteracaoPaciente, DadosCatalogo, Repositorio } from "./repositorio";
import {
  salvarCatalogoNoCache, lerCatalogoDoCache,
  salvarPacientesNoCache, lerPacientesDoCache,
  salvarProtocolosNoCache, lerProtocolosDoCache,
} from "./cacheOffline";

/**
 * A implementação de produção.
 *
 * Repare no que NÃO está aqui: nenhuma verificação de "esta pessoa pode ver
 * isto?". Não é esquecimento — é o desenho. Quem filtra é a política de
 * acesso do banco (0003_rls.sql). Uma consulta feita por paciente vencido
 * volta vazia porque o Postgres não entrega a linha, não porque o código
 * abaixo tenha lembrado de perguntar. É isso que faz o §34 do briefing valer
 * mesmo se alguém chamar a API por fora do app.
 */

function erro(contexto: string, e: { message: string } | null): void {
  if (e) throw new Error(`${contexto}: ${e.message}`);
}

function paraFichaDeViagem(dado: unknown): FichaDeViagem | null {
  if (!dado || typeof dado !== "object" || Array.isArray(dado)) return null;
  const ficha = dado as Record<string, unknown>;
  return {
    nome: textoOuNulo(ficha.nome),
    nascimento: textoOuNulo(ficha.nascimento),
    diagnosticos: textoOuNulo(ficha.diagnosticos),
  };
}

function paraDiarioDeViagem(dado: unknown): DiaDoDiarioDeViagem[] {
  if (!Array.isArray(dado)) return [];
  const numero = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : null);
  return dado
    .filter((d): d is Record<string, unknown> => d !== null && typeof d === "object" && typeof (d as Linha).dia === "string")
    .map((d) => ({
      dia: String(d.dia).slice(0, 10),
      onde: textoOuNulo(d.onde),
      inchaco: numero(d.inchaco),
      dor: numero(d.dor),
      azia: numero(d.azia),
      evacuacoes: numero(d.evacuacoes),
      bristol: numero(d.bristol),
      observacoes: textoOuNulo(d.observacoes),
      atualizadoEm: textoOuNulo(d.atualizadoEm),
    }));
}

export const repositorioSupabase: Repositorio = {
  async carregarCatalogo(): Promise<DadosCatalogo> {
    try {
      const sb = exigirSupabase();

      const [unidades, grupos, alimentos, equivalencias, conteudos, configuracoes] = await Promise.all([
        sb.from("unidades").select("*").eq("ativo", true).order("ordem"),
        sb.from("grupos_alimentares").select("*").eq("ativo", true).order("ordem"),
        sb.from("alimentos").select("*").order("nome"),
        sb.from("equivalencias").select("*"),
        sb.from("conteudos").select("*").order("ordem"),
        sb.from("configuracoes").select("*"),
      ]);

      erro("unidades", unidades.error);
      erro("grupos", grupos.error);
      erro("alimentos", alimentos.error);
      erro("equivalências", equivalencias.error);
      erro("conteúdos", conteudos.error);
      erro("configurações", configuracoes.error);

      const linhasConteudo = conteudos.data ?? [];

      const dados: DadosCatalogo = {
        unidades: (unidades.data ?? []).map(paraUnidade),
        grupos: (grupos.data ?? []).map(paraGrupo),
        alimentos: (alimentos.data ?? []).map(paraAlimento),
        equivalencias: (equivalencias.data ?? []).map(paraEquivalencia),
        categoriasComerFora: linhasConteudo
          .filter((l) => l.tipo === "comer_fora")
          .map(paraCategoriaComerFora),
        guias: linhasConteudo.filter((l) => l.tipo === "guia").map(paraGuia),
        configuracoes: paraConfiguracoes(configuracoes.data ?? []),
      };

      void salvarCatalogoNoCache(dados);
      return dados;
    } catch (e) {
      const cache = await lerCatalogoDoCache();
      if (cache) return cache;
      throw e;
    }
  },

  async listarFavoritos(): Promise<Favorito[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("favoritos")
      .select("*")
      .order("criado_em", { ascending: false });
    erro("favoritos", error);
    return (data ?? []).map((l) => ({
      id: `${l.tipo}:${l.ref_id}`,
      tipo: l.tipo,
      refId: l.ref_id,
      titulo: l.titulo,
      subtitulo: l.subtitulo,
      rota: l.rota,
      salvoEm: l.criado_em,
    }));
  },

  async salvarFavorito(favorito) {
    const sb = exigirSupabase();
    const { data: sessao } = await sb.auth.getUser();
    if (!sessao.user) throw new Error("Sessão expirada.");
    const { error } = await sb.from("favoritos").insert({
      perfil_id: sessao.user.id,
      tipo: favorito.tipo,
      ref_id: favorito.refId,
      titulo: favorito.titulo,
      subtitulo: favorito.subtitulo,
      rota: favorito.rota,
    });
    erro("salvar favorito", error);
  },

  async removerFavorito(id) {
    const sb = exigirSupabase();
    const [tipo, ...resto] = id.split(":");
    const { error } = await sb
      .from("favoritos")
      .delete()
      .eq("tipo", tipo)
      .eq("ref_id", resto.join(":"));
    erro("remover favorito", error);
  },

  async listarPlanos(): Promise<Plano[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("planos").select("*").eq("ativo", true).order("ordem");
    erro("planos", error);
    return (data ?? []).map(paraPlano);
  },

  async listarPacientes(): Promise<Paciente[]> {
    try {
      const sb = exigirSupabase();
      const { data, error } = await sb.from("pacientes_visao").select("*").order("nome");
      erro("pacientes", error);
      const lista = (data ?? []).map(paraPaciente);
      void salvarPacientesNoCache(lista);
      return lista;
    } catch (e) {
      const cache = await lerPacientesDoCache();
      if (cache) return cache;
      throw e;
    }
  },

  async criarPaciente(dados: NovoPaciente): Promise<Paciente> {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("pacientes")
      .insert({
        nome: dados.nome,
        email: dados.email.toLowerCase().trim(),
        telefone: dados.telefone ?? null,
        plano_id: dados.planoId,
        data_inicio: dados.dataInicio,
        data_fim: dados.dataFim,
        observacoes: dados.observacoes ?? null,
        condicao: dados.condicao.trim() || null,
      })
      .select()
      .single();
    erro("cadastrar paciente", error);
    return paraPaciente(data ?? {});
  },

  async alterarPaciente(id, alteracao: AlteracaoPaciente) {
    const sb = exigirSupabase();
    const linha: Record<string, unknown> = {};
    if (alteracao.nome !== undefined) linha.nome = alteracao.nome;
    if (alteracao.email !== undefined) linha.email = alteracao.email.toLowerCase().trim();
    if (alteracao.telefone !== undefined) linha.telefone = alteracao.telefone;
    if (alteracao.planoId !== undefined) linha.plano_id = alteracao.planoId;
    if (alteracao.dataInicio !== undefined) linha.data_inicio = alteracao.dataInicio;
    if (alteracao.dataFim !== undefined) linha.data_fim = alteracao.dataFim;
    if (alteracao.status !== undefined) linha.status = alteracao.status;
    if (alteracao.observacoes !== undefined) linha.observacoes = alteracao.observacoes;
    const { error } = await sb.from("pacientes").update(linha).eq("id", id);
    erro("alterar paciente", error);
  },

  async excluirPaciente(id) {
    const sb = exigirSupabase();
    // Vai para a lixeira por 30 dias, com tudo o que é dela (0102).
    const { error } = await sb.rpc("lixeira_apagar_paciente", { p_id: id });
    erro("excluir paciente", error);
  },

  /**
   * Envia o convite e anota o envio.
   *
   * O e-mail sai pelo próprio Supabase Auth, por link mágico. Foi escolhido
   * assim porque `inviteUserByEmail` exige a chave de serviço, que não pode
   * existir no navegador de jeito nenhum (§64) — precisaria de um servidor
   * só para isso. O link mágico faz o mesmo trabalho com a chave pública.
   *
   * E continua valendo a regra central: receber o e-mail cria uma conta, não
   * cria acesso. O acesso vem da linha em `pacientes`, que só a nutricionista
   * escreve, e da validade do período.
   */
  async registrarConvite(pacienteId, email) {
    const sb = exigirSupabase();
    const { error: erroEnvio } = await sb.auth.signInWithOtp({
      email: email.toLowerCase().trim(),
      options: {
        shouldCreateUser: true,
        emailRedirectTo: urlDaRota("/definir-senha"),
      },
    });
    erro("enviar convite", erroEnvio);

    const { data: sessao } = await sb.auth.getUser();
    const { error } = await sb.from("convites").insert({
      paciente_id: pacienteId,
      email: email.toLowerCase().trim(),
      enviado_por: sessao.user?.id ?? null,
    });
    erro("registrar convite", error);
  },

  async gerarCodigoDeAcesso(pacienteId) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("gerar_codigo_de_acesso", { p_paciente: pacienteId });
    erro("gerar o código de acesso", error);
    const l = (data ?? {}) as Linha;
    if (!l.codigo) throw new Error("O servidor não devolveu o código.");
    return { codigo: texto(l.codigo), expiraEm: texto(l.expiraEm) };
  },

  async gerarLinkConvite(pacienteId, email) {
    const sb = exigirSupabase();
    const { data, error } = await sb.functions.invoke("gerar-link-convite", {
      body: { email: email.toLowerCase().trim(), redirectTo: urlDaRota("/definir-senha") },
    });
    if (error) throw new Error(error.message || "Não foi possível gerar o link.");
    if (data?.error) throw new Error(data.error);
    if (!data?.link) throw new Error("O servidor não devolveu o link.");

    const { data: sessao } = await sb.auth.getUser();
    const { error: erroConvite } = await sb.from("convites").insert({
      paciente_id: pacienteId,
      email: email.toLowerCase().trim(),
      enviado_por: sessao.user?.id ?? null,
    });
    erro("registrar convite", erroConvite);

    return data.link as string;
  },

  async historicoDoPaciente(pacienteId): Promise<EventoHistorico[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("historico_admin")
      .select("*")
      .eq("paciente_id", pacienteId)
      .order("criado_em", { ascending: false })
      .limit(50);
    erro("histórico", error);
    return (data ?? []).map(paraEvento);
  },

  async salvarAlimento(alimento: Alimento, ativo: boolean) {
    const sb = exigirSupabase();
    const { error } = await sb.from("alimentos").upsert({
      id: alimento.id,
      nome: alimento.nome,
      grupo_id: alimento.grupoId,
      unidade_base_id: alimento.unidadeBaseId,
      porcao_quantidade: alimento.porcao?.quantidade ?? null,
      porcao_unidade_id: alimento.porcao?.unidadeId ?? null,
      quantidade_livre: alimento.quantidadeLivre,
      medidas: alimento.medidas,
      sem_gluten: alimento.atributos.semGluten,
      sem_lactose: alimento.atributos.semLactose,
      tags: alimento.tags,
      imagem_url: alimento.imagem,
      observacao: alimento.observacao,
      ativo,
    });
    erro("salvar alimento", error);
  },

  async salvarEquivalencia(equivalencia: Equivalencia, ativo: boolean) {
    const sb = exigirSupabase();
    const { error } = await sb.from("equivalencias").upsert({
      id: equivalencia.id,
      origem_alimento_id: equivalencia.origemAlimentoId,
      destino_alimento_id: equivalencia.destinoAlimentoId,
      tipo: equivalencia.regra.tipo,
      regra: equivalencia.regra,
      bidirecional: equivalencia.bidirecional,
      fonte: equivalencia.fonte,
      observacao: equivalencia.observacao,
      ativo,
    });
    erro("salvar equivalência", error);
  },

  async salvarCategoriaComerFora(categoria: CategoriaComerFora) {
    const sb = exigirSupabase();
    const { error } = await sb.from("conteudos").upsert({
      id: categoria.id,
      tipo: "comer_fora",
      titulo: categoria.nome,
      resumo: categoria.resumo,
      icone: categoria.icone,
      ordem: categoria.ordem,
      status: categoria.status === "publicado" ? "publicado" : "rascunho",
      corpo: {
        introducao: categoria.introducao,
        decisoes: categoria.decisoes,
        lembretes: categoria.lembretes,
      },
      tags: categoria.tags,
      // Quem controla a visibilidade de conteúdo é `status`, não `ativo`.
      // Mandar explícito evita que um upsert deixe a coluna no valor padrão
      // por omissão e mude o que ninguém pediu para mudar.
      ativo: true,
    });
    erro("salvar categoria", error);
  },

  async salvarGuia(guia: Guia) {
    const sb = exigirSupabase();
    const { error } = await sb.from("conteudos").upsert({
      id: guia.id,
      tipo: "guia",
      titulo: guia.titulo,
      tema: guia.tema,
      resumo: guia.resumo,
      ordem: guia.ordem,
      status: guia.status === "publicado" ? "publicado" : "rascunho",
      corpo: { secoes: guia.secoes },
      tags: guia.tags,
      ativo: true,
    });
    erro("salvar guia", error);
  },

  async salvarConfiguracoes(configuracoes: Configuracoes) {
    const sb = exigirSupabase();
    const linhas = [
      { chave: "nome_central", valor: configuracoes.nomeCentral },
      { chave: "frase_home", valor: configuracoes.fraseHome },
      { chave: "lema", valor: configuracoes.lema },
      { chave: "comer_fora_introducao", valor: configuracoes.comerForaIntroducao },
      { chave: "whatsapp", valor: configuracoes.whatsapp },
      { chave: "nome_nutricionista", valor: configuracoes.nomeNutricionista },
      { chave: "alerta_vencimento_dias", valor: configuracoes.alertaVencimentoDias },
      { chave: "chave_pix", valor: configuracoes.chavePix },
      { chave: "cupons", valor: configuracoes.cupons },
    ];
    const { error } = await sb.from("configuracoes").upsert(linhas);
    erro("salvar configurações", error);
  },

  async registrarAcesso() {
    const sb = exigirSupabase();
    // Marcar presença não pode atrapalhar o uso do app: se falhar, segue.
    try {
      await sb.rpc("registrar_acesso");
    } catch {
      /* rede instável ou sessão trocando — o app continua igual */
    }
  },

  // ---------------------------------------------------------------- desafio

  /**
   * Garante que o desafio do mês exista (0060). Quem abre o app a chama; se já
   * há desafio no mês, o banco não faz nada. Falhar aqui nunca pode impedir a
   * tela de abrir, então o erro é engolido: o botão "Criar o desafio de <mês>"
   * continua lá como plano B.
   */
  async garantirDesafioDoMes() {
    try {
      await exigirSupabase().rpc("garantir_desafio_do_mes");
    } catch {
      /* rede instável — a leitura que vem a seguir mostra o que há */
    }
  },

  async carimboDoConteudo() {
    try {
      const { data, error } = await exigirSupabase().rpc("meu_carimbo_de_conteudo");
      return error || typeof data !== "string" ? null : data;
    } catch {
      return null;
    }
  },

  async meuDesafio() {
    await repositorioSupabase.garantirDesafioDoMes();
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_desafio");
    erro("carregar o desafio", error);
    const desafio = (data ?? { temDesafio: false, saldoAcumulado: 0, recompensas: [] }) as MeuDesafio;
    // O ranking de `meu_desafio` não traz o acumulado; vem da função do ranking,
    // na mesma ordem. Se ela falhar, o ranking segue sem o número pequeno.
    if (desafio.temDesafio && desafio.desafio?.id && (desafio.ranking?.length ?? 0) > 0) {
      try {
        desafio.ranking = await repositorioSupabase.rankingDoDesafio(desafio.desafio.id);
      } catch {
        /* fica o ranking de antes */
      }
    }
    return desafio;
  },

  async enviarAcao(acaoId: string, observacao?: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("enviar_acao", { p_acao: acaoId, p_observacao: observacao ?? null });
    erro("marcar a ação", error);
  },

  async cancelarEnvio(envioId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("cancelar_envio", { p_envio: envioId });
    erro("desfazer o envio", error);
  },

  async registrarIndicacaoPor(
    pacienteId: string,
    nome: string,
    email?: string | null,
    telefone?: string | null,
  ) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("registrar_indicacao_por", {
      p_paciente: pacienteId,
      p_nome: nome,
      p_email: email ?? null,
      p_telefone: telefone ?? null,
    });
    erro("registrar a indicação", error);
    return texto(data);
  },

  async limparPontosAntigos(confirmar: boolean) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("limpar_pontos_antigos", { p_confirmar: confirmar });
    erro(confirmar ? "limpar os pontos antigos" : "ver os pontos antigos", error);
    const d = (data ?? {}) as Linha;
    return {
      corte: texto(d.corte),
      linhas: numero(d.linhas),
      pacientes: numero(d.pacientes),
      pontos: numero(d.pontos),
      saldoNegativo: numero(d.saldoNegativo),
      apagou: d.apagou === true,
    };
  },

  async registrarIndicacao(nome: string, email?: string | null, telefone?: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("registrar_indicacao", {
      p_nome: nome,
      p_email: email ?? null,
      p_telefone: telefone ?? null,
    });
    erro("registrar a indicação", error);
  },

  async listarDesafios() {
    await repositorioSupabase.garantirDesafioDoMes();
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("desafios")
      .select("*")
      .order("data_inicio", { ascending: false });
    erro("listar desafios", error);
    return (data ?? []).map((l: Linha) => ({
      id: texto(l.id),
      nome: texto(l.nome),
      descricao: textoOuNulo(l.descricao),
      lema: textoOuNulo(l.lema),
      regras: textoOuNulo(l.regras),
      dataInicio: texto(l.data_inicio),
      dataFim: texto(l.data_fim),
      status: (l.status as DesafioAdmin["status"]) ?? "rascunho",
      situacao: situacaoDoDesafio(texto(l.status), texto(l.data_inicio), texto(l.data_fim)),
      semanaAtual: semanaDoDesafio(texto(l.data_inicio), texto(l.data_fim)),
      totalDeSemanas: totalDeSemanas(texto(l.data_inicio), texto(l.data_fim)),
    }));
  },

  async salvarDesafio(desafio) {
    const sb = exigirSupabase();
    const linha = {
      nome: desafio.nome,
      descricao: desafio.descricao ?? null,
      lema: desafio.lema ?? null,
      regras: desafio.regras ?? null,
      data_inicio: desafio.dataInicio,
      data_fim: desafio.dataFim,
      status: desafio.status ?? "rascunho",
    };
    const { error } = desafio.id
      ? await sb.from("desafios").update(linha).eq("id", desafio.id)
      : await sb.from("desafios").insert(linha);
    erro("salvar o desafio", error);
  },

  async painelDoDesafio(desafioId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("painel_do_desafio", { p_desafio: desafioId });
    erro("carregar o painel do desafio", error);
    return data as PainelDoDesafio;
  },

  async historicoMensalDePontos(meses = 6): Promise<MesDoHistorico[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("historico_mensal_de_pontos", { p_meses: meses });
    erro("carregar o histórico de pontos", error);
    return ((data ?? []) as Linha[]).map((m) => ({
      mes: texto(m.mes),
      total: numero(m.total),
      ranking: (Array.isArray(m.ranking) ? (m.ranking as Linha[]) : []).map((r) => ({
        pacienteId: texto(r.pacienteId),
        nome: texto(r.nome),
        pontos: numero(r.pontos),
        resgatou: numero(r.resgatou),
        saldo: numero(r.saldo),
        recompensa: textoOuNulo(r.recompensa),
      })),
    }));
  },

  async meuHistoricoDePontos(): Promise<MesDaMinhaEvolucao[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_historico_de_pontos", { p_meses: 6 });
    erro("carregar a sua evolução", error);
    return ((data ?? []) as Linha[]).map((m) => ({
      mes: texto(m.mes),
      pontos: numero(m.pontos),
      saldo: numero(m.saldo),
      posicao: m.posicao === null || m.posicao === undefined ? null : numero(m.posicao),
      participantes: numero(m.participantes),
    }));
  },

  async rankingDoDesafio(desafioId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("ranking_do_desafio", { p_desafio: desafioId });
    erro("carregar o ranking", error);
    return (data ?? []).map((l: Linha) => ({
      posicao: numero(l.posicao),
      nome: texto(l.nome),
      pontos: numero(l.pontos),
      acumulado: numero(l.acumulado),
      souEu: l.sou_eu === true,
    }));
  },

  async rankingGeral(): Promise<LinhaDoRankingGeral[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("ranking_geral");
    erro("carregar o ranking geral", error);
    return (data ?? []).map((l: Linha) => ({
      posicao: numero(l.posicao),
      pacienteId: texto(l.paciente_id),
      nome: texto(l.nome),
      saldo: numero(l.saldo),
    }));
  },

  async enviosPendentes(desafioId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("desafio_envios")
      .select("id, semana, observacao, enviado_em, pacientes(nome), desafio_acoes(nome, pontos)")
      .eq("desafio_id", desafioId)
      .eq("status", "enviado")
      .order("enviado_em", { ascending: true });
    erro("listar pendências", error);
    return (data ?? []).map((l: Linha) => ({
      id: texto(l.id),
      pacienteNome: texto((l.pacientes as Linha | null)?.nome),
      acaoNome: texto((l.desafio_acoes as Linha | null)?.nome),
      pontos: numero((l.desafio_acoes as Linha | null)?.pontos),
      semana: l.semana === null ? null : numero(l.semana),
      observacao: textoOuNulo(l.observacao),
      enviadoEm: texto(l.enviado_em),
    }));
  },

  async aprovarEnvio(envioId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("aprovar_envio", { p_envio: envioId });
    erro("aprovar", error);
  },

  async recusarEnvio(envioId: string, motivo?: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("recusar_envio", { p_envio: envioId, p_motivo: motivo ?? null });
    erro("recusar", error);
  },

  async acoesDoDesafio(desafioId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("desafio_acoes")
      .select("id, chave, nome, pontos, periodicidade, max_por_semana, ativo")
      .eq("desafio_id", desafioId)
      .order("ordem", { ascending: true });
    erro("listar as ações do desafio", error);
    return (data ?? []).map((l: Linha) => ({
      id: texto(l.id),
      chave: texto(l.chave),
      nome: texto(l.nome),
      pontos: numero(l.pontos),
      periodicidade: (l.periodicidade as AcaoAdmin["periodicidade"]) ?? "semanal",
      maxPorSemana: l.max_por_semana === undefined ? 1 : numero(l.max_por_semana),
      ativo: l.ativo !== false,
    }));
  },

  async concederAcao(pacienteId: string, acaoId: string, semana?: number | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("conceder_acao", {
      p_paciente: pacienteId,
      p_acao: acaoId,
      p_semana: semana ?? null,
    });
    erro("lançar a ação", error);
  },

  async ajustarPontos(pacienteId: string, pontos: number, motivo: string, desafioId?: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("ajustar_pontos", {
      p_paciente: pacienteId,
      p_pontos: pontos,
      p_motivo: motivo,
      p_desafio: desafioId ?? null,
    });
    erro("ajustar pontos", error);
  },

  async listarIndicacoes() {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("indicacoes")
      .select("id, nome_indicada, email_indicada, telefone_indicada, status, criado_em, pacientes!indicacoes_paciente_indicadora_id_fkey(nome)")
      .order("criado_em", { ascending: false });
    erro("listar indicações", error);
    return (data ?? []).map((l: Linha) => ({
      id: texto(l.id),
      indicadoraNome: texto((l.pacientes as Linha | null)?.nome),
      nomeIndicada: texto(l.nome_indicada),
      emailIndicada: textoOuNulo(l.email_indicada),
      telefoneIndicada: textoOuNulo(l.telefone_indicada),
      status: (l.status as IndicacaoPendente["status"]) ?? "registrada",
      criadoEm: texto(l.criado_em),
    }));
  },

  async resumoIndicacoes() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("resumo_indicacoes");
    erro("carregar o resumo de indicações", error);
    return (data ?? []) as ResumoIndicacao[];
  },

  async validarIndicacao(indicacaoId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("validar_indicacao", { p_indicacao: indicacaoId });
    erro("validar a indicação", error);
  },

  async recusarIndicacao(indicacaoId: string, motivo?: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("recusar_indicacao", {
      p_indicacao: indicacaoId,
      p_motivo: motivo ?? null,
    });
    erro("recusar a indicação", error);
  },
  // ------------------------------------------------- rastreabilidade alimentar

  async minhaReintroducao() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("minha_reintroducao");
    erro("carregar a rastreabilidade", error);
    return data as Reintroducao;
  },

  async registrarReintroducao(registro: NovoRegistroDeReintroducao) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("registrar_reintroducao", {
      p_item: registro.itemId ?? null,
      p_nome_novo: registro.nomeNovo ?? null,
      p_data: registro.data ?? null,
      p_horario: registro.horario ?? null,
      p_quantidade: registro.quantidade ?? null,
      p_preparo: registro.preparo ?? null,
      p_sintomas: registro.sintomas ?? [],
      p_intensidade: registro.intensidade ?? null,
      p_bristol: registro.bristol ?? null,
      p_observacao: registro.observacao ?? null,
    });
    erro("registrar o alimento", error);
  },

  async ligarItemAoMapa(itemId: string, alimentoId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("ligar_item_ao_mapa", {
      p_item: itemId,
      p_alimento: alimentoId,
    });
    erro("ligar o alimento ao Mapa", error);
  },

  async definirMarcacaoItem(itemId: string, marcacao: MarcadorDoAlimento[] | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_marcacao_item", {
      p_item: itemId,
      p_marcacao: marcacao,
    });
    erro("gravar a marcação", error);
  },

  async desligarItemDoMapa(itemId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("desligar_item_do_mapa", { p_item: itemId });
    erro("desfazer a ligação", error);
  },

  async registrarReintroducaoPorPaciente(
    pacienteId: string,
    registro: NovoRegistroDeReintroducao,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("registrar_reintroducao_admin", {
      p_paciente: pacienteId,
      p_item: registro.itemId ?? null,
      p_nome_novo: registro.nomeNovo ?? null,
      p_alimento: registro.alimentoId ?? null,
      p_data: registro.data ?? null,
      p_horario: registro.horario ?? null,
      p_quantidade: registro.quantidade ?? null,
      p_preparo: registro.preparo ?? null,
      p_sintomas: registro.sintomas ?? [],
      p_intensidade: registro.intensidade ?? null,
      p_bristol: registro.bristol ?? null,
      p_observacao: registro.observacao ?? null,
    });
    erro("lançar o registro", error);
  },

  async editarRegistroReintroducao(registroId: string, registro: NovoRegistroDeReintroducao) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("editar_registro_reintroducao", {
      p_registro: registroId,
      p_data: registro.data ?? null,
      p_horario: registro.horario ?? null,
      p_quantidade: registro.quantidade ?? null,
      p_preparo: registro.preparo ?? null,
      p_sintomas: registro.sintomas ?? [],
      p_intensidade: registro.intensidade ?? null,
      p_bristol: registro.bristol ?? null,
      p_observacao: registro.observacao ?? null,
    });
    erro("salvar o registro", error);
  },

  async excluirRegistroReintroducao(registroId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_registro_reintroducao", { p_registro: registroId });
    erro("apagar o registro", error);
  },

  async marcarRelevanciaReintroducao(itemId: string, relevante: boolean) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("marcar_relevancia_reintroducao", {
      p_item: itemId,
      p_relevante: relevante,
    });
    erro("guardar essa escolha", error);
  },

  async listarAlimentosDoMaterial() {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("reintroducao_alimentos")
      .select("id, nome, categoria, semana_sugerida, porcao_referencia, observacao")
      .eq("ativo", true)
      .order("ordem", { ascending: true });
    erro("carregar o material de reintrodução", error);
    return (data ?? []).map((l: Linha) => ({
      id: texto(l.id),
      nome: texto(l.nome),
      categoria: (l.categoria as AlimentoDoMaterial["categoria"]) ?? "outros",
      semanaSugerida: l.semana_sugerida === null ? null : numero(l.semana_sugerida),
      porcaoReferencia: textoOuNulo(l.porcao_referencia),
      observacao: textoOuNulo(l.observacao),
    }));
  },

  async reintroducaoDoPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("reintroducao_do_paciente", { p_paciente: pacienteId });
    erro("carregar o acompanhamento", error);
    return data as Reintroducao;
  },

  async definirRastreioDoPaciente(pacienteId: string, ativo: boolean) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_rastreio_do_paciente", {
      p_paciente: pacienteId,
      p_ativo: ativo,
    });
    erro("salvar o rastreio", error);
  },

  async rastreiosAtivos() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("rastreios_ativos");
    erro("carregar quem tem rastreio", error);
    return (data ?? []) as string[];
  },

  async recomecarRastreio(pacienteId: string, opcoes: OpcoesDoRecomeco) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("recomecar_rastreio", {
      p_paciente: pacienteId,
      p_inicio: opcoes.inicio,
      p_zerar_status: opcoes.zerarStatus,
      p_apagar_lista: opcoes.apagarLista,
      p_apagar_recado: opcoes.apagarRecado,
    });
    erro("começar o novo rastreio", error);
    return { numero: Number((data as Linha | null)?.numero ?? 0) };
  },

  async rastreiosAnteriores(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("reintroducao_rodadas")
      .select("id, numero, inicio, fim, registros, classificados")
      .eq("paciente_id", pacienteId)
      .order("numero", { ascending: false });
    erro("carregar os rastreios anteriores", error);
    return ((data ?? []) as Linha[]).map(
      (l): RastreioAnterior => ({
        id: texto(l.id),
        numero: Number(l.numero),
        inicio: textoOuNulo(l.inicio),
        fim: texto(l.fim),
        registros: Number(l.registros ?? 0),
        classificados: Number(l.classificados ?? 0),
      }),
    );
  },

  async rastreioAnterior(id: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("reintroducao_rodadas").select("dados").eq("id", id).single();
    erro("abrir o rastreio anterior", error);
    // O mesmo JSON que reintroducao_do_paciente devolvia naquele dia.
    return ((data as Linha | null)?.dados ?? {}) as Reintroducao;
  },

  async adicionarItensReintroducao(pacienteId: string, alimentos: string[]) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("adicionar_itens_reintroducao", {
      p_paciente: pacienteId,
      p_alimentos: alimentos,
    });
    erro("adicionar os alimentos", error);
    return numero(data);
  },

  async adicionarItemLivreReintroducao(pacienteId: string, nome: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("adicionar_item_livre_reintroducao", {
      p_paciente: pacienteId,
      p_nome: nome,
    });
    erro("adicionar o alimento", error);
  },

  async removerItemReintroducao(itemId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("remover_item_reintroducao", { p_item: itemId });
    erro("tirar o alimento da lista", error);
  },

  async definirStatusReintroducao(itemId: string, status: StatusReintroducao, nota?: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_status_reintroducao", {
      p_item: itemId,
      p_status: status,
      p_nota: nota ?? null,
    });
    erro("salvar a classificação", error);
  },

  async definirAcompanhamentoReintroducao(
    pacienteId: string,
    inicio: string | null,
    orientacao: string | null,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_acompanhamento_reintroducao", {
      p_paciente: pacienteId,
      p_inicio: inicio,
      p_orientacao: orientacao,
    });
    erro("salvar o acompanhamento", error);
  },

  // ------------------------------------------------------- protocolo alimentar

  async meuProtocolo(): Promise<Protocolo | null> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_protocolo");
    erro("carregar seu protocolo", error);
    return paraProtocolo(data as Linha | null);
  },

  async protocolosDasPacientes(): Promise<ResumoProtocolo[]> {
    try {
      const sb = exigirSupabase();
      const { data, error } = await sb.rpc("protocolos_das_pacientes");
      erro("carregar os protocolos", error);
      const lista = ((data ?? []) as Linha[]).map((linha) => ({
        pacienteId: texto(linha.pacienteId),
        nome: texto(linha.nome),
        situacao: (linha.situacao === "publicado" ? "publicado" : "sem") as "publicado" | "sem",
        temRascunho: linha.temRascunho === true,
        publicadoEm: textoOuNulo(linha.publicadoEm),
      }));
      void salvarProtocolosNoCache(lista);
      return lista;
    } catch (e) {
      const cache = await lerProtocolosDoCache();
      if (cache) return cache;
      throw e;
    }
  },

  async protocoloDoPaciente(pacienteId: string): Promise<FichaProtocolo> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("protocolo_do_paciente", { p_paciente: pacienteId });
    erro("abrir o protocolo", error);
    const ficha = (data ?? {}) as Linha;
    return {
      rascunho: paraProtocolo(ficha.rascunho as Linha | null),
      publicado: paraProtocolo(ficha.publicado as Linha | null),
      historico: ((ficha.historico ?? []) as Linha[]).map((v) => ({
        id: texto(v.id),
        titulo: texto(v.titulo),
        versao: numero(v.versao),
        publicadoEm: textoOuNulo(v.publicadoEm),
        atualizadoEm: texto(v.atualizadoEm),
      })),
    };
  },

  async salvarRascunhoProtocolo(
    pacienteId: string,
    titulo: string,
    conteudo: ConteudoProtocolo,
    ajustes: string | null,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("salvar_rascunho_protocolo", {
      p_paciente: pacienteId,
      p_titulo: titulo,
      p_conteudo: conteudo,
      p_ajustes: ajustes,
    });
    erro("salvar o rascunho", error);
  },

  async publicarProtocolo(pacienteId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("publicar_protocolo", { p_paciente: pacienteId });
    erro("publicar o protocolo", error);
  },

  async definirAjustesProtocolo(pacienteId: string, ajustes: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_ajustes_protocolo", {
      p_paciente: pacienteId,
      p_ajustes: ajustes,
    });
    erro("salvar os ajustes", error);
  },

  async descartarRascunhoProtocolo(pacienteId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("descartar_rascunho_protocolo", { p_paciente: pacienteId });
    erro("descartar o rascunho", error);
  },

  async restaurarProtocolo(protocoloId: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("restaurar_protocolo", { p_protocolo: protocoloId });
    erro("restaurar a versão", error);
  },

  async enviarFotoDoProtocolo(pacienteId: string, foto: Blob): Promise<string> {
    const sb = exigirSupabase();
    const ext = foto.type === "image/png" ? "png" : "jpg";
    const caminho = `${pacienteId}/${crypto.randomUUID()}.${ext}`;
    const { error: erroEnvio } = await sb.storage.from("protocolo-fotos").upload(caminho, foto, {
      contentType: foto.type || "image/jpeg",
      upsert: false,
    });
    erro("enviar a foto", erroEnvio);
    return caminho;
  },

  async enderecoFotoProtocolo(caminho: string): Promise<string> {
    const sb = exigirSupabase();
    const { data, error } = await sb.storage.from("protocolo-fotos").createSignedUrl(caminho, 3600);
    erro("abrir a foto", error);
    if (!data?.signedUrl) throw new Error("Não consegui abrir esta foto.");
    return data.signedUrl;
  },

  async apagarFotoDoProtocolo(caminho: string): Promise<void> {
    const sb = exigirSupabase();
    const { error } = await sb.storage.from("protocolo-fotos").remove([caminho]);
    erro("apagar a foto", error);
  },

  async listarGruposProtocolo(): Promise<GrupoDoProtocolo[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("listar_grupos_protocolo");
    erro("carregar os grupos", error);
    return ((data ?? []) as Linha[]).map((g) => ({
      id: texto(g.id),
      nome: texto(g.nome),
      itens: ((g.itens ?? []) as Linha[]).map((i) => ({
        alimento: texto(i.alimento),
        quantidade: texto(i.quantidade),
      })),
    }));
  },

  async salvarGrupoProtocolo(id: string | null, nome: string, itens: GrupoDoProtocolo["itens"]) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("salvar_grupo_protocolo", {
      p_id: id,
      p_nome: nome,
      p_itens: itens,
    });
    erro("salvar o grupo", error);
  },

  async excluirGrupoProtocolo(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_grupo_protocolo", { p_id: id });
    erro("apagar o grupo", error);
  },

  async minhaAvaliacao(): Promise<MinhaAvaliacao | null> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("minha_avaliacao");
    erro("carregar sua avaliação", error);
    if (!data) return null;
    const linha = data as Linha;
    return {
      id: texto(linha.id),
      data: texto(linha.data),
      dados: (linha.dados ?? {}) as DadosAvaliacao,
      total: numero(linha.total),
      inicio: textoOuNulo(linha.inicio),
      historico: ((linha.historico ?? []) as Linha[]).map((h) => ({
        id: texto(h.id),
        data: texto(h.data),
        dados: (h.dados ?? {}) as DadosAvaliacao,
      })),
    };
  },

  async avaliacoesDoPaciente(pacienteId: string): Promise<AvaliacaoFisica[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("avaliacoes_do_paciente", { p_paciente: pacienteId });
    erro("carregar as avaliações", error);
    return ((data ?? []) as Linha[]).map((a) => ({
      id: texto(a.id),
      data: texto(a.data),
      dados: (a.dados ?? {}) as DadosAvaliacao,
      publicada: a.publicada === true,
    }));
  },

  async salvarAvaliacaoFisica(
    id: string | null,
    pacienteId: string,
    data: string,
    dados: DadosAvaliacao,
    publicada: boolean,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("salvar_avaliacao_fisica", {
      p_id: id,
      p_paciente: pacienteId,
      p_data: data,
      p_dados: dados,
      p_publicada: publicada,
    });
    erro("salvar a avaliação", error);
  },

  async excluirAvaliacaoFisica(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_avaliacao_fisica", { p_id: id });
    erro("apagar a avaliação", error);
  },

  // ------------------------------------------------------- evolução de treino

  async meuTreino(): Promise<Treino | null> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_treino");
    erro("carregar seu treino", error);
    return data ? lerTreino(data as Linha) : null;
  },

  async meusTreinos(): Promise<Treino[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meus_treinos");
    erro("carregar seus treinos", error);
    return ((data ?? []) as Linha[]).map(lerTreino);
  },

  async possoEscreverTreino(): Promise<PermissaoDeTreino> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("posso_escrever_treino");
    erro("conferir se você pode escrever o treino", error);
    const linha = (data ?? {}) as Linha;
    return {
      // `=== true`, e não "o que vier": uma resposta estranha do banco tem
      // de cair para "não pode". O pior caso vira um botão que não aparece,
      // e não uma tela que promete salvar e não salva.
      pode: linha.pode === true,
      motivo: (textoOuNulo(linha.motivo) as PermissaoDeTreino["motivo"]) ?? null,
      meuTreinoId: textoOuNulo(linha.meuTreinoId),
    };
  },

  async sessoesDeTreino(pacienteId?: string | null): Promise<SessaoDeTreino[]> {
    const sb = exigirSupabase();
    // `p_paciente` nulo quer dizer "as minhas". Mandar o id de outra pessoa
    // sendo paciente é recusado pelo BANCO, não pela tela — e é isso que a
    // bateria 05 prova.
    const { data, error } = await sb.rpc("sessoes_de_treino", {
      p_paciente: pacienteId ?? null,
      p_limite: 200,
    });
    erro("carregar os treinos", error);
    return ((data ?? []) as Linha[]).map(lerSessao);
  },

  async registrarSessaoTreino(
    id: string | null,
    pacienteId: string | null,
    treinoId: string | null,
    data: string,
    observacao: string,
    series: SerieParaSalvar[],
    duracaoMin?: number | null,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("registrar_sessao_treino", {
      p_id: id,
      p_paciente: pacienteId,
      p_treino: treinoId,
      p_data: data,
      p_observacao: observacao,
      p_duracao_min: duracaoMin ?? null,
      // Número de verdade, não o texto digitado: o banco não lê "22,5" e
      // derrubava o treino inteiro por causa de uma vírgula.
      p_series: series.map((s) => ({
        ...s,
        carga: numeroDeTexto(String(s.carga ?? "")),
        repeticoes: numeroDeTexto(String(s.repeticoes ?? "")),
      })),
    });
    erro("registrar o treino", error);
  },

  async excluirSessaoTreino(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_sessao_treino", { p_id: id });
    erro("apagar o treino", error);
  },

  async treinosDoPaciente(pacienteId: string): Promise<Treino[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("treinos_do_paciente", { p_paciente: pacienteId });
    erro("carregar os treinos", error);
    return ((data ?? []) as Linha[]).map(lerTreino);
  },

  async treinoLiberado(pacienteId: string): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("treino_liberado", { p_paciente: pacienteId });
    erro("conferir a área de treino", error);
    return data === true;
  },

  async acessosDoPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("acessos_do_paciente", { p_paciente: pacienteId });
    erro("carregar os acessos", error);
    const l = (data ?? {}) as Linha;
    return {
      rastreio: l.rastreio === true,
      treino: l.treino === true,
      // O desafio nasce LIGADO: na dúvida, o estado que não muda nada para
      // quem já estava participando.
      desafio: l.desafio !== false,
      restricoes: l.restricoes === true,
      fodmap: l.fodmap === true,
      protocolo: l.protocolo === true,
      avaliacao: l.avaliacao === true,
      metas: l.metas === true,
    };
  },

  async definirDesafioDoPaciente(pacienteId: string, ativo: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_desafio_do_paciente", {
      p_paciente: pacienteId,
      p_ativo: ativo,
    });
    erro("liberar o desafio", error);
    return data !== false;
  },

  async definirTreinoDoPaciente(pacienteId: string, ativo: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_treino_do_paciente", {
      p_paciente: pacienteId,
      p_ativo: ativo,
    });
    erro("liberar a área de treino", error);
    return data === true;
  },

  async definirRestricoesDoPaciente(pacienteId: string, ativo: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_restricoes_do_paciente", {
      p_paciente: pacienteId,
      p_ativo: ativo,
    });
    erro("liberar as restrições", error);
    return data === true;
  },

  async definirFodmapDoPaciente(pacienteId: string, ativo: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_fodmap_do_paciente", {
      p_paciente: pacienteId,
      p_ativo: ativo,
    });
    erro("liberar o FODMAP", error);
    return data === true;
  },

  async salvarTreino(
    id: string | null,
    pacienteId: string | null,
    nome: string,
    observacao: string,
    ativo: boolean,
    exercicios: ExercicioParaSalvar[],
    rotulo?: string | null,
  ): Promise<string> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("salvar_treino", {
      p_id: id,
      p_paciente: pacienteId,
      p_nome: nome,
      p_observacao: observacao,
      p_ativo: ativo,
      p_exercicios: exercicios,
      p_rotulo: rotulo ?? null,
    });
    erro("salvar o treino", error);
    return (data as Linha)?.id as string ?? id ?? "";
  },

  async excluirTreino(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_treino", { p_id: id });
    erro("apagar o treino", error);
  },

  // --------------------------------------------- panorama e consultas

  async panoramaDosPacientes(): Promise<PanoramaDoPaciente[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("panorama_dos_pacientes", { p_dias: 28 });
    erro("carregar o panorama", error);
    return ((data ?? []) as Linha[]).map(lerPanorama);
  },

  async exportarTudo(): Promise<unknown> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("exportar_tudo");
    erro("gerar o backup", error);
    return data;
  },

  async oQueMudou(): Promise<OQueMudou | null> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("o_que_mudou");
    erro("carregar o seu resumo", error);
    if (!data) return null;
    const l = data as Linha;
    return {
      temMarco: l.temMarco === true,
      desde: textoOuNulo(l.desde),
      dias: numeroOuNulo(l.dias),
      proximaConsulta: textoOuNulo(l.proximaConsulta),
      pesoAntes: numeroOuNulo(l.pesoAntes),
      pesoAgora: numeroOuNulo(l.pesoAgora),
      marcacoesDeMeta: numeroOuNulo(l.marcacoesDeMeta) ?? 0,
      metasAtivas: numeroOuNulo(l.metasAtivas) ?? 0,
      registrosDeRastreio: numeroOuNulo(l.registrosDeRastreio) ?? 0,
      alimentosTestados: numeroOuNulo(l.alimentosTestados) ?? 0,
      // NULO continua nulo: é "a aba não está liberada", que é diferente
      // de "ela não treinou".
      treinos: numeroOuNulo(l.treinos),
      minutosDeCardio: numeroOuNulo(l.minutosDeCardio),
    };
  },

  async consultasDe(pacienteId: string): Promise<Consulta[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("consultas_de", { p_paciente: pacienteId });
    erro("carregar as consultas", error);
    return ((data ?? []) as Linha[]).map(lerConsulta);
  },

  async salvarConsulta(id: string | null, pacienteId: string | null, dados: ConsultaParaSalvar) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("salvar_consulta", {
      p_id: id,
      p_paciente: pacienteId,
      p_data: dados.data || null,
      // Hora em branco fica NULA, nunca "00:00": nulo quer dizer "ela só
      // marcou o dia", e meia-noite quer dizer meia-noite.
      p_hora: dados.hora || null,
      p_tipo: dados.tipo,
      p_status: dados.status,
      p_resumo: dados.resumo,
      p_observacoes: dados.observacoes,
    });
    erro("salvar a consulta", error);
  },

  async excluirConsulta(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_consulta", { p_id: id });
    erro("apagar a consulta", error);
  },

  // ------------------------------------------------- metas do acompanhamento

  async metasDe(pacienteId?: string | null): Promise<Meta[]> {
    const sb = exigirSupabase();
    // `p_paciente` nulo quer dizer "as minhas". Mandar o id de outra pessoa
    // sendo paciente é recusado pelo BANCO, não pela tela.
    const { data, error } = await sb.rpc("metas_de", {
      p_paciente: pacienteId ?? null,
      p_dias: 120,
    });
    erro("carregar as metas", error);
    return ((data ?? []) as Linha[]).map(lerMeta);
  },

  async salvarMeta(id: string | null, pacienteId: string | null, dados: MetaParaSalvar) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("salvar_meta", {
      p_id: id,
      p_paciente: pacienteId,
      p_titulo: dados.titulo,
      p_descricao: dados.descricao,
      p_categoria: dados.categoria,
      p_frequencia: dados.frequencia,
      // Campo em branco vira NULO, nunca zero: alvo zero seria uma meta que
      // nasce cumprida.
      p_alvo: numeroOuNuloDeTexto(dados.alvo),
      p_unidade: dados.unidade,
      p_inicio: dados.inicio || null,
      p_prazo: dados.prazo || null,
      p_status: dados.status,
    });
    erro("salvar a meta", error);
  },

  async definirStatusMeta(id: string, status: StatusDaMeta): Promise<StatusDaMeta> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_status_meta", { p_id: id, p_status: status });
    erro("mudar o status da meta", error);
    // O que voltou é o que ficou GRAVADO, não o que o clique pediu.
    return (texto(data) || status) as StatusDaMeta;
  },

  async excluirMeta(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_meta", { p_id: id });
    erro("apagar a meta", error);
  },

  async registrarMeta(metaId: string, data: string, quantidade: string, observacao: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("registrar_meta", {
      p_meta: metaId,
      p_data: data || null,
      p_quantidade: numeroOuNuloDeTexto(quantidade),
      p_observacao: observacao,
    });
    erro("marcar a meta", error);
  },

  async apagarRegistroMeta(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("apagar_registro_meta", { p_id: id });
    erro("desmarcar", error);
  },

  // --------------------------------------------------------- cardio e metas

  async sessoesDeCardio(pacienteId?: string | null): Promise<CardioSessao[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("sessoes_de_cardio", {
      p_paciente: pacienteId ?? null,
      p_limite: 200,
    });
    erro("carregar o cardio", error);
    return ((data ?? []) as Linha[]).map((c) => ({
      id: texto(c.id),
      data: texto(c.data),
      tipo: texto(c.tipo),
      duracaoMin: numeroOuNulo(c.duracaoMin),
      distanciaKm: numeroOuNulo(c.distanciaKm),
      intensidade: textoOuNulo(c.intensidade),
      observacao: textoOuNulo(c.observacao),
    }));
  },

  async registrarCardio(
    id: string | null,
    pacienteId: string | null,
    data: string,
    tipo: string,
    duracaoMin: string,
    distanciaKm: string,
    intensidade: string,
    observacao: string,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("registrar_cardio", {
      p_id: id,
      p_paciente: pacienteId,
      p_data: data,
      p_tipo: tipo,
      // Campo em branco vai NULO, não zero: a bicicleta da academia não dá
      // distância, e zero diria que ela andou zero quilômetro.
      p_duracao: aNumero(duracaoMin),
      p_distancia: aNumero(distanciaKm),
      p_intensidade: intensidade,
      p_observacao: observacao,
    });
    erro("registrar o cardio", error);
  },

  async excluirCardio(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_cardio", { p_id: id });
    erro("apagar o registro", error);
  },

  async metasSemanais(pacienteId?: string | null): Promise<MetaSemanal[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("metas_semanais_de", {
      p_paciente: pacienteId ?? null,
      p_semanas: 12,
    });
    erro("carregar as metas", error);
    return ((data ?? []) as Linha[]).map((m) => ({
      id: texto(m.id),
      semanaInicio: texto(m.semanaInicio),
      tipo: m.tipo === "cardio" ? "cardio" : "treino",
      alvo: numeroOuNulo(m.alvo) ?? 0,
      unidade: texto(m.unidade),
    }));
  },

  async definirMetaSemanal(
    pacienteId: string,
    semana: string,
    tipo: TipoDeMeta,
    alvo: string,
    unidade: string,
  ) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_meta_semanal", {
      p_paciente: pacienteId,
      p_semana: semana,
      p_tipo: tipo,
      p_alvo: aNumero(alvo),
      p_unidade: unidade,
    });
    erro("definir a meta", error);
  },

  async excluirMetaSemanal(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_meta_semanal", { p_id: id });
    erro("apagar a meta", error);
  },

  // ---------------------------------------------------------------------
  // Questionários e check-in semanal
  // ---------------------------------------------------------------------

  async listarQuestionarios(): Promise<Questionario[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("listar_questionarios");
    erro("carregar os questionários", error);
    return ((data ?? []) as Linha[]).map(paraQuestionario);
  },

  async salvarQuestionario(
    id: string | null,
    titulo: string,
    descricao: string | null,
    periodicidade: PeriodicidadeQuestionario,
    ativo: boolean,
    perguntas: PerguntaQuestionario[],
    mostraPontuacao: boolean,
  ): Promise<string> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("salvar_questionario", {
      p_id: id,
      p_titulo: titulo,
      p_descricao: descricao,
      p_periodicidade: periodicidade,
      p_ativo: ativo,
      p_mostra_pontuacao: mostraPontuacao,
      p_perguntas: perguntas.map((p) => ({
        // Pergunta nova vai sem id; o banco cria. Mandar string vazia faria
        // o `::uuid` estourar.
        id: p.id ?? null,
        texto: p.texto,
        tipo: p.tipo,
        obrigatoria: p.obrigatoria,
        opcoes: p.opcoes,
        peso: p.peso,
        invertida: p.invertida,
        eixoId: p.eixoId ?? null,
        pontosOpcoes: p.pontosOpcoes ?? [],
      })),
    });
    erro("salvar o questionário", error);
    return String(data);
  },

  async listarEixosCheckin(): Promise<EixoCheckin[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("listar_eixos_checkin");
    erro("carregar os eixos", error);
    return ((data ?? []) as Linha[]).map((e) => ({
      id: texto(e.id),
      nome: texto(e.nome),
      ordem: numero(e.ordem),
    }));
  },

  async salvarEixosCheckin(eixos: { id: string | null; nome: string }[]): Promise<EixoCheckin[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("salvar_eixos_checkin", {
      p_eixos: eixos.map((e) => ({ id: e.id ?? null, nome: e.nome })),
    });
    erro("salvar os eixos", error);
    return ((data ?? []) as Linha[]).map((e) => ({
      id: texto(e.id),
      nome: texto(e.nome),
      ordem: numero(e.ordem),
    }));
  },

  async reaplicarRegua(questionarioId: string, pacienteId: string): Promise<number> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("reaplicar_regua", {
      p_questionario: questionarioId,
      p_paciente: pacienteId,
    });
    erro("reaplicar a régua", error);
    return numero(data);
  },

  async definirQuestionarioDoPaciente(
    questionarioId: string,
    pacienteId: string,
    ativo: boolean,
  ): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_questionario_do_paciente", {
      p_questionario: questionarioId,
      p_paciente: pacienteId,
      p_ativo: ativo,
    });
    erro("atribuir o questionário", error);
    return data === true;
  },

  async meusQuestionarios(): Promise<MeuQuestionario[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meus_questionarios");
    erro("carregar seus questionários", error);
    return ((data ?? []) as Linha[]).map(paraMeuQuestionario);
  },

  async responderQuestionario(questionarioId: string, respostas: RespostaEnviada[]) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("responder_questionario", {
      p_questionario: questionarioId,
      p_respostas: respostas.map((r) => ({
        perguntaId: r.perguntaId,
        numero: r.numero,
        texto: r.texto,
        json: r.json ?? null,
      })),
    });
    erro("enviar suas respostas", error);
    const resultado = data as { alertas?: { codigo: string; nivel: string; mensagem: string }[] } | null;
    return (resultado?.alertas ?? []).map((a) => ({
      codigo: a.codigo,
      nivel: a.nivel as "vermelho" | "amarelo",
      mensagem: a.mensagem,
    }));
  },

  // ---------------------------------------------------------------------
  // Exames
  // ---------------------------------------------------------------------

  async enviarExame(
    pacienteId: string | null,
    arquivo: File,
    data: string | null,
    descricao: string | null,
  ): Promise<void> {
    const sb = exigirSupabase();

    const recusa = porQueNaoServe(arquivo);
    if (recusa) throw new Error(recusa);

    // De quem é a pasta. Para a paciente é sempre a dela — e o banco
    // confere de novo, porque esta conta é do lado do navegador.
    let dona = pacienteId;
    if (!dona) {
      const { data, error } = await sb.rpc("minha_pasta_de_exames");
      erro("descobrir sua pasta", error);
      dona = textoOuNulo(data);
    }
    if (!dona) throw new Error("Não encontrei o cadastro da paciente.");

    const caminho = caminhoDoExame(dona, arquivo.name);
    const tipo = arquivo.type || tipoPelaExtensao(arquivo.name);

    const { error: erroEnvio } = await sb.storage.from("exames").upload(caminho, arquivo, {
      contentType: tipo,
      // `false`: nunca sobrescrever. Sobrescrever exame seria perder exame.
      upsert: false,
    });
    erro("enviar o arquivo", erroEnvio);

    const { error: erroRegistro } = await sb.rpc("registrar_exame", {
      p_paciente: pacienteId,
      p_caminho: caminho,
      p_nome: arquivo.name,
      p_tipo: tipo,
      p_tamanho: arquivo.size,
      p_data: data,
      p_descricao: descricao,
    });

    if (erroRegistro) {
      // O arquivo subiu e a linha não gravou. Sem esta limpeza, o balde
      // acumularia arquivos que nenhuma tela mostra e ninguém consegue
      // apagar — lixo invisível ocupando um plano de 1 GB.
      await sb.storage.from("exames").remove([caminho]);
      erro("registrar o exame", erroRegistro);
    }
  },

  async examesDoPaciente(pacienteId: string): Promise<Exame[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("exames_do_paciente", { p_paciente: pacienteId });
    erro("carregar os exames", error);
    return ((data ?? []) as Linha[]).map(paraExame);
  },

  async meusExames(): Promise<Exame[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meus_exames");
    erro("carregar seus exames", error);
    return ((data ?? []) as Linha[]).map(paraExame);
  },

  async enderecoDoExame(caminho: string): Promise<string> {
    const sb = exigirSupabase();
    // Cinco minutos: tempo de abrir e ler, e curto o bastante para um
    // endereço que vazou não valer nada amanhã.
    const { data, error } = await sb.storage.from("exames").createSignedUrl(caminho, 300);
    erro("abrir o arquivo", error);
    if (!data?.signedUrl) throw new Error("Não consegui abrir este arquivo.");
    return data.signedUrl;
  },

  async apagarExame(id: string): Promise<void> {
    const sb = exigirSupabase();
    // A função devolve o caminho JUSTAMENTE para o arquivo poder ir junto.
    const { data, error } = await sb.rpc("apagar_exame", { p_id: id });
    erro("apagar o exame", error);
    const caminho = texto(data);
    if (caminho) await sb.storage.from("exames").remove([caminho]);
  },

  async espacoDosExames(): Promise<EspacoDosExames> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("espaco_dos_exames");
    erro("carregar o espaço", error);
    const l = (data ?? {}) as Linha;
    return {
      arquivos: numero(l.arquivos),
      bytes: numero(l.bytes),
      pacientesComExame: numero(l.pacientesComExame),
    };
  },

  // ---------------------------------------------------------------------
  // Marcadores de exame
  // ---------------------------------------------------------------------

  async registrarMarcadores(
    pacienteId: string,
    data: string,
    marcadores: MarcadorParaSalvar[],
    exameId?: string | null,
  ): Promise<number> {
    const sb = exigirSupabase();
    const { data: n, error } = await sb.rpc("registrar_marcadores", {
      p_paciente: pacienteId,
      p_data: data,
      p_marcadores: marcadores.map((m) => ({
        codigo: m.codigo,
        nome: m.nome,
        valor: m.valor,
        unidade: m.unidade,
        refMin: m.refMin ?? null,
        refMax: m.refMax ?? null,
      })),
      p_exame_id: exameId ?? null,
    });
    erro("registrar os marcadores", error);
    return numero(n);
  },

  async marcadoresDoPaciente(pacienteId: string): Promise<GrupoDeMarcadores[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("marcadores_do_paciente", { p_paciente: pacienteId });
    erro("carregar os marcadores", error);
    return ((data ?? []) as Linha[]).map((g) => ({
      data: texto(g.data),
      exameId: textoOuNulo(g.exameId),
      marcadores: ((g.marcadores ?? []) as Linha[]).map(paraMarcador),
    }));
  },

  async evolucaoMarcador(pacienteId: string, codigo: string): Promise<PontoEvolucao[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("evolucao_marcador", {
      p_paciente: pacienteId,
      p_codigo: codigo,
    });
    erro("carregar a evolução", error);
    return ((data ?? []) as Linha[]).map((p) => ({
      data: texto(p.data),
      valor: numero(p.valor),
      unidade: texto(p.unidade),
      refMin: p.refMin != null ? numero(p.refMin) : null,
      refMax: p.refMax != null ? numero(p.refMax) : null,
    }));
  },

  async apagarMarcadoresDaData(pacienteId: string, data: string): Promise<void> {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("apagar_marcadores_da_data", {
      p_paciente: pacienteId,
      p_data: data,
    });
    erro("apagar os marcadores", error);
  },

  // ---------------------------------------------------------------------
  // Fases do método
  // ---------------------------------------------------------------------

  async listarFases(): Promise<Fase[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("listar_fases");
    erro("carregar as fases", error);
    return ((data ?? []) as Linha[]).map((l) => ({
      id: texto(l.id),
      nome: texto(l.nome),
      descricao: textoOuNulo(l.descricao),
      ordem: numero(l.ordem),
      ativa: l.ativa !== false,
      pacientes: numero(l.pacientes),
      temHistorico: l.temHistorico === true,
    }));
  },

  async salvarFase(
    id: string | null,
    nome: string,
    descricao: string | null,
    ordem: number,
    ativa: boolean,
  ): Promise<string> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("salvar_fase", {
      p_id: id,
      p_nome: nome,
      p_descricao: descricao,
      p_ordem: ordem,
      p_ativa: ativa,
    });
    erro("salvar a fase", error);
    return texto(data);
  },

  async excluirFase(id: string): Promise<string> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("excluir_fase", { p_id: id });
    erro("excluir a fase", error);
    return texto(data);
  },

  async moverDeFase(
    pacienteId: string,
    faseId: string,
    inicio: string | null,
    observacao: string | null,
  ): Promise<void> {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("mover_de_fase", {
      p_paciente: pacienteId,
      p_fase: faseId,
      p_inicio: inicio,
      p_observacao: observacao,
    });
    erro("mudar a fase", error);
  },

  async apagarMudancaDeFase(id: string): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("apagar_mudanca_de_fase", { p_id: id });
    erro("apagar a mudança", error);
    return data === true;
  },

  async fasesDoPaciente(pacienteId: string): Promise<MudancaDeFase[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("fases_do_paciente", { p_paciente: pacienteId });
    erro("carregar o histórico de fases", error);
    return ((data ?? []) as Linha[]).map((l) => ({
      id: texto(l.id),
      faseId: texto(l.faseId),
      fase: texto(l.fase),
      inicio: texto(l.inicio),
      observacao: textoOuNulo(l.observacao),
    }));
  },

  async minhaFase(): Promise<MinhaFase> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("minha_fase");
    erro("carregar sua fase", error);
    const l = (data ?? {}) as Linha;
    return {
      temFase: l.temFase === true,
      atualId: textoOuNulo(l.atualId) ?? undefined,
      desde: textoOuNulo(l.desde) ?? undefined,
      fases: (Array.isArray(l.fases) ? (l.fases as Linha[]) : []).map((f) => ({
        id: texto(f.id),
        nome: texto(f.nome),
        descricao: textoOuNulo(f.descricao),
        ordem: numero(f.ordem),
        atual: f.atual === true,
      })),
    };
  },

  async painelFinanceiro(desde: string | null): Promise<PainelFinanceiro> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("painel_financeiro", { p_desde: desde });
    erro("carregar o financeiro", error);
    const l = (data ?? {}) as Linha;
    const totais = (l.totais ?? {}) as Linha;
    return {
      cobrancas: (Array.isArray(l.cobrancas) ? (l.cobrancas as Linha[]) : []).map(paraCobranca),
      totais: {
        aberto: numero(totais.aberto),
        atrasado: numero(totais.atrasado),
        recebidoNoMes: numero(totais.recebidoNoMes),
        previstoNoMes: numero(totais.previstoNoMes),
      },
    };
  },

  async valoresDosPacientes(): Promise<ValorDoPaciente[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("valores_dos_pacientes");
    erro("carregar os valores", error);
    return ((data ?? []) as Linha[]).map((l) => ({
      id: texto(l.id),
      nome: texto(l.nome),
      telefone: textoOuNulo(l.telefone),
      situacao: texto(l.situacao),
      valorMensal: l.valorMensal === null || l.valorMensal === undefined ? null : numero(l.valorMensal),
      diaDeVencimento:
        l.diaDeVencimento === null || l.diaDeVencimento === undefined
          ? null
          : numero(l.diaDeVencimento),
    }));
  },

  async gerarCobrancas(competencia: string): Promise<number> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("gerar_cobrancas", { p_competencia: competencia });
    erro("gerar as cobranças", error);
    return numero(data);
  },

  async baixarCobranca(id: string, paga: boolean, forma: string | null, pagoEm: string | null) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("baixar_cobranca", {
      p_id: id,
      p_paga: paga,
      p_forma: forma,
      p_pago_em: pagoEm,
    });
    erro("dar baixa", error);
    return texto(data);
  },

  async cancelarCobranca(id: string): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("cancelar_cobranca", { p_id: id });
    erro("cancelar a cobrança", error);
    return data === true;
  },

  async registrarLembreteCobranca(id: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("registrar_lembrete_cobranca", { p_id: id });
    erro("registrar o lembrete", error);
    const l = (data ?? {}) as Linha;
    return { lembradaEm: texto(l.lembradaEm), lembretes: numero(l.lembretes) };
  },

  async definirValorDoPaciente(pacienteId: string, valor: number | null, dia: number | null) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_valor_do_paciente", {
      p_paciente: pacienteId,
      p_valor: valor,
      p_dia: dia,
    });
    erro("definir o valor", error);
    const l = (data ?? {}) as Linha;
    return {
      valor: l.valor === null || l.valor === undefined ? null : numero(l.valor),
      dia: l.dia === null || l.dia === undefined ? null : numero(l.dia),
    };
  },

  async balancoFinanceiro(meses: number): Promise<Balanco> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("balanco_financeiro", { p_meses: meses });
    erro("carregar o balanço", error);
    const l = (data ?? {}) as Linha;
    const totais = (l.totais ?? {}) as Linha;
    return {
      meses: (Array.isArray(l.meses) ? (l.meses as Linha[]) : []).map((m) => ({
        mes: texto(m.mes),
        total: numero(m.total),
        entradas: numero(m.entradas),
      })),
      porForma: (Array.isArray(l.porForma) ? (l.porForma as Linha[]) : []).map((f) => ({
        forma: texto(f.forma) as FormaDePagamento,
        total: numero(f.total),
        entradas: numero(f.entradas),
      })),
      totais: {
        noPeriodo: numero(totais.noPeriodo),
        noMes: numero(totais.noMes),
        mesPassado: numero(totais.mesPassado),
        mediaMensal: numero(totais.mediaMensal),
      },
      recebimentos: (Array.isArray(l.recebimentos) ? (l.recebimentos as Linha[]) : []).map(
        paraRecebimento,
      ),
    };
  },

  async registrarRecebimento(
    id: string | null,
    pacienteId: string | null,
    descricao: string | null,
    valor: number,
    data: string | null,
    forma: FormaDePagamento,
    observacao: string | null,
  ): Promise<string> {
    const sb = exigirSupabase();
    const { data: resposta, error } = await sb.rpc("registrar_recebimento", {
      p_id: id,
      p_paciente: pacienteId,
      p_descricao: descricao,
      p_valor: valor,
      p_data: data,
      p_forma: forma,
      p_observacao: observacao,
    });
    erro("registrar o recebimento", error);
    return texto(resposta);
  },

  async apagarRecebimento(id: string): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("apagar_recebimento", { p_id: id });
    erro("apagar o recebimento", error);
    return data === true;
  },

  async marcarRevisado(envioId: string, revisado: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("marcar_revisado", {
      p_envio: envioId,
      p_revisado: revisado,
    });
    erro("marcar como revisado", error);
    return data === true;
  },

  async listarAlertasPendentes(): Promise<AlertaPendente[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("listar_alertas_pendentes");
    erro("carregar os alertas", error);
    const arr = Array.isArray(data) ? data : (data as AlertaPendente[] | null) ?? [];
    return arr as AlertaPendente[];
  },

  async atualizarAlerta(alertaId: string, status: string, nota?: string | null): Promise<void> {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("atualizar_alerta", {
      p_alerta: alertaId,
      p_status: status,
      p_nota: nota ?? null,
    });
    erro("atualizar o alerta", error);
  },

  async listarCheckinPendentes(): Promise<CheckinPendente[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("checkin_pendentes_da_semana");
    erro("carregar os check-ins pendentes", error);
    const arr = Array.isArray(data) ? data : [];
    return arr as CheckinPendente[];
  },

  async listarCheckinRespondidos(): Promise<CheckinRespondido[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("checkin_respondidos_nao_revisados");
    erro("carregar os check-ins respondidos", error);
    const arr = Array.isArray(data) ? data : [];
    return arr as CheckinRespondido[];
  },

  async listarLembretesRetorno(dias = 50): Promise<PacienteLembreteRetorno[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("pacientes_para_lembrete_retorno", { p_dias: dias });
    erro("carregar lembretes de retorno", error);
    const arr = Array.isArray(data) ? data : [];
    return arr as PacienteLembreteRetorno[];
  },

  async ocultarPerguntasCheckin(
    questionarioId: string,
    pacienteId: string,
    ocultas: string[],
  ): Promise<void> {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("ocultar_perguntas_checkin", {
      p_questionario: questionarioId,
      p_paciente: pacienteId,
      p_ocultas: ocultas,
    });
    erro("salvar perguntas ocultas", error);
  },

  async questionariosDoPaciente(pacienteId: string): Promise<QuestionarioDoPaciente[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("questionarios_do_paciente", {
      p_paciente: pacienteId,
    });
    erro("carregar as respostas", error);
    return ((data ?? []) as Linha[]).map(paraQuestionarioDoPaciente);
  },

  // -----------------------------------------------------------------------
  // Cérebro do Nutri
  // -----------------------------------------------------------------------

  async fontesDoCerebro(): Promise<FonteDoCerebro[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("fontes_do_cerebro");
    erro("carregar o Cérebro", error);
    return ((data ?? []) as Linha[]).map(paraFonte);
  },

  async registrarFonte(dados) {
    const sb = exigirSupabase();
    let caminho: string | null = null;
    let tamanho = 0;

    if (dados.tipo === "pdf") {
      if (!dados.arquivo) throw new Error("Faltou o PDF.");
      const recusa = porQueNaoServeCerebro(dados.arquivo);
      if (recusa) throw new Error(recusa);
      caminho = caminhoDoPdf(dados.arquivo.name);
      tamanho = dados.arquivo.size;
      const { error: erroEnvio } = await sb.storage
        .from("cerebro-do-nutri")
        .upload(caminho, dados.arquivo, {
          contentType: "application/pdf",
          upsert: false,
        });
      erro("enviar o PDF", erroEnvio);
    }

    const { data, error } = await sb.rpc("registrar_fonte", {
      p_titulo: dados.titulo,
      p_fonte: dados.fonte,
      p_tipo: dados.tipo,
      p_caminho: caminho,
      p_conteudo: dados.conteudo,
      p_tamanho: tamanho,
    });

    if (error) {
      if (caminho) await sb.storage.from("cerebro-do-nutri").remove([caminho]);
      erro("registrar a fonte", error);
    }
    return texto(data);
  },

  async salvarTrechos(fonteId, trechos) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("salvar_trechos", {
      p_fonte_id: fonteId,
      p_trechos: trechos.map((t) => ({
        ordem: t.ordem,
        trecho: t.trecho,
        ...(t.embedding ? { embedding: t.embedding } : {}),
      })),
    });
    erro("salvar os trechos", error);
    return numero(data);
  },

  async apagarFonte(fonteId) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("apagar_fonte", { p_id: fonteId });
    erro("apagar a fonte", error);
    const caminho = textoOuNulo(data);
    if (caminho) await sb.storage.from("cerebro-do-nutri").remove([caminho]);
  },

  async buscarNoCerebro(pergunta, embedding) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("buscar_no_cerebro", {
      p_pergunta: pergunta,
      p_embedding: embedding ?? null,
      p_limite: 8,
    });
    erro("buscar no Cérebro", error);
    return ((data ?? []) as Linha[]).map(paraTrechoCitado);
  },

  async pendenciasDoCerebro() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("trechos_pendentes_de_embedding");
    erro("ver o que falta indexar", error);
    const l = (data ?? {}) as Linha;
    return {
      total: numero(l.total),
      pendentes: numero(l.pendentes),
      fontes: numero(l.fontes),
    };
  },

  async registrarSugestao(pacienteId, pergunta, resposta, citacoes) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("registrar_sugestao", {
      p_paciente: pacienteId,
      p_pergunta: pergunta,
      p_resposta: resposta,
      p_citacoes: citacoes,
    });
    erro("registrar a sugestão", error);
    return texto(data);
  },

  async darFeedbackSugestao(sugestaoId, feedback, condutaFinal, motivo) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("dar_feedback_sugestao", {
      p_id: sugestaoId,
      p_feedback: feedback,
      p_conduta: condutaFinal,
      p_motivo: motivo,
    });
    erro("gravar o feedback", error);
  },

  async sugestoesDoPaciente(pacienteId) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("sugestoes_do_paciente", { p_paciente: pacienteId });
    erro("carregar as sugestões", error);
    return ((data ?? []) as Linha[]).map(paraSugestao);
  },

  async metricasDeAcompanhamento(): Promise<MetricasDeAcompanhamento> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("metricas_acompanhamento");
    erro("carregar as métricas", error);
    const l = (data ?? {}) as Linha;
    const ouNulo = (v: unknown) => (typeof v === "number" ? v : v == null ? null : numero(v));
    return {
      ativas: numero(l.ativas),
      encerradas: numero(l.encerradas),
      permanenciaMediaDias: ouNulo(l.permanenciaMediaDias),
      pacientesQuePagaram: numero(l.pacientesQuePagaram),
      totalRecebido: numero(l.totalRecebido),
      ticketMedio: ouNulo(l.ticketMedio),
      valorMensalMedioAtivas: ouNulo(l.valorMensalMedioAtivas),
    };
  },

  async enviarFotoDoDiario(foto, refeicao, legenda, data) {
    const sb = exigirSupabase();
    // A pasta é sempre a da própria paciente; o banco confere de novo.
    const { data: pasta, error: erroPasta } = await sb.rpc("minha_pasta_do_diario");
    erro("descobrir sua pasta", erroPasta);
    const dona = textoOuNulo(pasta);
    if (!dona) throw new Error("Não encontrei o seu cadastro.");

    const caminho = caminhoDaFoto(dona);
    const { error: erroEnvio } = await sb.storage.from("diario-fotos").upload(caminho, foto, {
      contentType: "image/jpeg",
      upsert: false,
    });
    erro("enviar a foto", erroEnvio);

    const { error: erroRegistro } = await sb.rpc("registrar_diario_foto", {
      p_caminho: caminho,
      p_refeicao: refeicao,
      p_legenda: legenda,
      p_data: data,
    });
    if (erroRegistro) {
      // A foto subiu e a linha não gravou: sem esta limpeza o balde
      // acumularia fotos que nenhuma tela mostra.
      await sb.storage.from("diario-fotos").remove([caminho]);
      erro("registrar a foto", erroRegistro);
    }
  },

  async meuDiario(): Promise<FotoDoDiario[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_diario", { p_dias: 60 });
    erro("carregar o seu diário", error);
    return ((data ?? []) as Linha[]).map(paraFotoDoDiario);
  },

  async diarioDoPaciente(pacienteId: string): Promise<FotoDoDiario[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("diario_do_paciente", { p_paciente: pacienteId, p_dias: 60 });
    erro("carregar o diário", error);
    return ((data ?? []) as Linha[]).map(paraFotoDoDiario);
  },

  async enderecoDaFoto(caminho: string): Promise<string> {
    const sb = exigirSupabase();
    // Uma hora: o tempo de olhar a lista. O balde é privado, então o
    // endereço que vazar deixa de valer.
    const { data, error } = await sb.storage.from("diario-fotos").createSignedUrl(caminho, 3600);
    erro("abrir a foto", error);
    if (!data?.signedUrl) throw new Error("Não consegui abrir esta foto.");
    return data.signedUrl;
  },

  async curtirFoto(id: string, curtida: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("curtir_diario_foto", { p_id: id, p_curtida: curtida });
    erro("curtir a foto", error);
    return data === true;
  },

  async apagarFotoDoDiario(id: string): Promise<void> {
    const sb = exigirSupabase();
    // A função devolve o caminho justamente para o arquivo poder ir junto.
    const { data, error } = await sb.rpc("apagar_diario_foto", { p_id: id });
    erro("apagar a foto", error);
    const caminho = texto(data);
    if (caminho) await sb.storage.from("diario-fotos").remove([caminho]);
  },

  async enviarMensagemDeRefeicao(pacienteId, refeicao, texto) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("enviar_mensagem_refeicao", {
      p_paciente: pacienteId,
      p_refeicao: refeicao,
      p_texto: texto,
    });
    erro("enviar a mensagem", error);
  },

  async conversaDaRefeicao(pacienteId, refeicao): Promise<MensagemDaRefeicao[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("conversa_da_refeicao", {
      p_paciente: pacienteId,
      p_refeicao: refeicao,
    });
    erro("carregar a conversa", error);
    return ((data ?? []) as Linha[]).map((m) => ({
      id: texto(m.id),
      autor: m.autor === "nutri" ? "nutri" : "paciente",
      texto: texto(m.texto),
      criadoEm: texto(m.criadoEm),
      lida: m.lida === true,
    }));
  },

  async marcarConversaLida(pacienteId, refeicao) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("marcar_conversa_lida", {
      p_paciente: pacienteId,
      p_refeicao: refeicao,
    });
    erro("marcar a conversa como lida", error);
  },

  async resumoDasConversas(pacienteId): Promise<ResumoDaConversa[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("resumo_das_conversas", { p_paciente: pacienteId });
    erro("carregar as conversas", error);
    return ((data ?? []) as Linha[]).map((r) => ({
      refeicao: texto(r.refeicao),
      total: numero(r.total),
      naoLidas: numero(r.naoLidas),
      ultimaEm: texto(r.ultimaEm),
      ultimoAutor: r.ultimoAutor === "nutri" ? "nutri" : "paciente",
    }));
  },










  // ---------------------------------------------------------------------
  // Termo de uso, privacidade e direitos (LGPD) — 0063
  // ---------------------------------------------------------------------

  async lerTermo() {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("termo_de_uso")
      .select("versao, texto, publicado_em")
      .order("versao", { ascending: false })
      .limit(1);
    erro("ler o termo de uso", error);
    const l = (data ?? [])[0];
    if (!l) return { versao: 0, texto: TERMO_PADRAO, publicadoEm: null };
    return { versao: Number(l.versao), texto: texto(l.texto), publicadoEm: textoOuNulo(l.publicado_em) };
  },

  async meuTermo() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_termo");
    erro("ver o aceite do termo", error);
    return paraEstadoDoTermo(data);
  },

  async aceitarTermo(versao: number) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("aceitar_termo", { p_versao: versao });
    erro("registrar o aceite", error);
    return paraEstadoDoTermo(data);
  },

  async publicarTermo(textoNovo: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("publicar_termo", { p_texto: textoNovo });
    erro("publicar o termo", error);
    const d = (data ?? {}) as { versao?: number; mudou?: boolean };
    return { versao: Number(d.versao ?? 0), mudou: Boolean(d.mudou) };
  },

  async situacaoDosAceites() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("situacao_dos_aceites");
    erro("ver os aceites do termo", error);
    const d = (data ?? {}) as Record<string, number>;
    return {
      versao: Number(d.versao ?? 0),
      aceitaram: Number(d.aceitaram ?? 0),
      comConta: Number(d.comConta ?? 0),
      pendentes: Number(d.pendentes ?? 0),
    };
  },

  async exportarMeusDados() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("exportar_meus_dados");
    erro("baixar os meus dados", error);
    return data;
  },

  async exportarFichaCompleta(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("exportar_ficha_completa", { p_paciente: pacienteId });
    erro("exportar a ficha", error);
    return data;
  },

  async pedirExclusaoDosMeusDados(motivo: string | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("pedir_exclusao_dos_meus_dados", { p_motivo: motivo });
    erro("pedir a exclusão", error);
  },

  async meusPedidosLgpd() {
    return listarPedidosLgpd();
  },

  async pedidosLgpd() {
    return listarPedidosLgpd();
  },

  async concluirBoasVindas() {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("concluir_boas_vindas");
    erro("registrar as boas-vindas", error);
  },

  async atenderPedidoLgpd(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("atender_pedido_lgpd", { p_pedido: id });
    erro("marcar o pedido como atendido", error);
  },

  async registrarHidratacao(ml: number, tipo = "agua") {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("registrar_hidratacao", { p_ml: ml, p_tipo: tipo });
    erro("registrar hidratação", error);
    const d = (data ?? {}) as { id?: string };
    return { id: texto(d.id ?? "") };
  },

  async desfazerHidratacao(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("desfazer_hidratacao", { p_id: id });
    erro("desfazer hidratação", error);
  },

  async minhaHidratacao(): Promise<MinhaHidratacao> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("minha_hidratacao");
    erro("carregar hidratação", error);
    const d = (data ?? {}) as { metaMl?: number | null; hoje?: unknown[]; historico?: unknown[] };
    return {
      metaMl: typeof d.metaMl === "number" ? d.metaMl : null,
      hoje: Array.isArray(d.hoje) ? (d.hoje as RegistroHidratacao[]) : [],
      historico: Array.isArray(d.historico) ? (d.historico as DiaHidratacao[]) : [],
    };
  },

  async definirMetaHidratacao(pacienteId: string, metaMl: number) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_meta_hidratacao", {
      p_paciente_id: pacienteId,
      p_meta_ml: metaMl,
    });
    erro("definir meta de hidratação", error);
  },

  async hidratacaoDoPaciente(pacienteId: string, dias = 30) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("hidratacao_do_paciente", {
      p_paciente_id: pacienteId,
      p_dias: dias,
    });
    erro("carregar hidratação do paciente", error);
    const d = (data ?? {}) as { metaMl?: number | null; dias?: unknown[] };
    return {
      metaMl: typeof d.metaMl === "number" ? d.metaMl : null,
      dias: Array.isArray(d.dias) ? (d.dias as { data: string; totalMl: number }[]) : [],
    };
  },

  // -- Restrições alimentares (0079) --

  async salvarRestricao(
    pacienteId: string,
    id: string | null,
    tipo: string,
    alimento: string,
    gravidade: string,
    notas: string | null,
    alimentoIds: string[] | null = null,
    origem: "consulta" | "rastreio" | null = null,
  ) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("salvar_restricao", {
      p_paciente_id: pacienteId,
      p_id: id,
      p_tipo: tipo,
      p_alimento: alimento,
      p_gravidade: gravidade,
      p_notas: notas,
      p_alimento_ids: alimentoIds,
      p_origem: origem,
    });
    erro("salvar restrição", error);
    return (data ?? { id: id ?? "" }) as { id: string };
  },

  async excluirRestricao(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("excluir_restricao", { p_id: id });
    erro("excluir restrição", error);
  },

  async restricoesDoPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("restricoes_do_paciente", { p_paciente_id: pacienteId });
    erro("carregar restrições do paciente", error);
    return (Array.isArray(data) ? data : []) as RestricaoAlimentar[];
  },

  async minhasRestricoes() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("minhas_restricoes");
    erro("carregar minhas restrições", error);
    return (Array.isArray(data) ? data : []) as RestricaoAlimentar[];
  },

  async meusAlimentosRestritos(): Promise<AlimentoRestrito[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meus_alimentos_restritos");
    erro("carregar as restrições da troca", error);
    return (Array.isArray(data) ? data : []) as AlimentoRestrito[];
  },

  // -- Rota Viagem (0086) --

  async meuGuiaDeViagem() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_guia_viagem");
    erro("carregar o guia de viagem", error);
    const l = (data ?? {}) as Linha;
    const guia = normalizarGuia(l.conteudo);
    return guia ? { guia, ficha: paraFichaDeViagem(l.ficha) } : null;
  },

  async meuDiarioDeViagem() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meu_diario_de_viagem");
    erro("carregar o diário da viagem", error);
    return paraDiarioDeViagem(data);
  },

  async anotarDiarioDeViagem(dia: string, campos: CamposDoDiario) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("anotar_diario_de_viagem", { p_dia: dia, p_dados: campos });
    erro("salvar o diário da viagem", error);
  },

  async viagemDoPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("viagem_do_paciente", { p_paciente: pacienteId });
    erro("carregar o Rota Viagem da paciente", error);
    const l = (data ?? {}) as Linha;
    return {
      liberado: l.liberado === true,
      guia: normalizarGuia(l.conteudo),
      guiaAtualizadoEm: textoOuNulo(l.guiaAtualizadoEm),
      ficha: paraFichaDeViagem(l.ficha),
      diario: paraDiarioDeViagem(l.diario),
    };
  },

  async salvarGuiaDeViagem(pacienteId: string, guia: GuiaDeViagem, ficha: FichaDeViagem | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("salvar_guia_viagem", {
      p_paciente: pacienteId,
      p_conteudo: guia,
      p_ficha: ficha,
    });
    erro("salvar o guia de viagem", error);
  },

  async definirViagemDoPaciente(pacienteId: string, ativo: boolean): Promise<boolean> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_viagem_do_paciente", { p_paciente: pacienteId, p_ativo: ativo });
    erro("liberar o Rota Viagem", error);
    return data === true;
  },

  async guiasDeViagemParaCopiar() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("guias_viagem_para_copiar");
    erro("listar os guias de viagem", error);
    return (Array.isArray(data) ? data : [])
      .filter((g): g is Linha => g !== null && typeof g === "object" && typeof (g as Linha).pacienteId === "string")
      .map((g) => ({
        pacienteId: String(g.pacienteId),
        nome: texto(g.nome),
        destinos: texto(g.destinos),
        periodo: texto(g.periodo),
      }));
  },

  // -- Fotos evolutivas (0081) --






  // -- Cozinha (0095) --

  async minhaCozinha() {
    const sb = exigirSupabase();
    // A RLS já recorta: só as publicadas e as enviadas para ela.
    const [receitas, enviadas] = await Promise.all([
      sb.from("receitas").select("*").eq("ativo", true).order("titulo"),
      sb.from("receitas_enviadas").select("receita_id"),
    ]);
    erro("carregar as receitas", receitas.error);
    erro("carregar as receitas enviadas", enviadas.error);
    return {
      receitas: (receitas.data ?? []).map(paraReceita),
      enviadas: (enviadas.data ?? []).map((l) => texto((l as Linha).receita_id)),
    };
  },

  async receitasDaNutri() {
    const sb = exigirSupabase();
    const [receitas, enviadas] = await Promise.all([
      sb.from("receitas").select("*").eq("ativo", true).order("titulo"),
      sb.from("receitas_enviadas").select("receita_id, paciente_id"),
    ]);
    erro("carregar as receitas", receitas.error);
    erro("carregar os envios das receitas", enviadas.error);
    const porReceita = new Map<string, string[]>();
    for (const l of (enviadas.data ?? []) as Linha[]) {
      const id = texto(l.receita_id);
      porReceita.set(id, [...(porReceita.get(id) ?? []), texto(l.paciente_id)]);
    }
    return (receitas.data ?? []).map((l) => {
      const r = paraReceita(l);
      return { ...r, enviadaPara: porReceita.get(r.id) ?? [] };
    });
  },

  async salvarReceita(receita: ReceitaParaSalvar) {
    const sb = exigirSupabase();
    const linha = {
      titulo: receita.titulo.trim(),
      categoria: receita.categoria,
      minutos: receita.minutos,
      porcoes: receita.porcoes,
      tags: receita.tags,
      ingredientes: receita.ingredientes,
      preparo: receita.preparo,
      dica: receita.dica?.trim() || null,
      numeros: receita.numeros,
      publicada: receita.publicada,
    };
    const { data, error } = receita.id
      ? await sb.from("receitas").update(linha).eq("id", receita.id).select("id").single()
      : await sb.from("receitas").insert(linha).select("id").single();
    erro("salvar a receita", error);
    return { id: texto((data as Linha | null)?.id) };
  },

  async apagarReceita(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("lixeira_apagar_receita", { p_id: id });
    erro("apagar a receita", error);
  },

  async alimentosDaNutri() {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("alimentos_da_nutri").select("id, dados").order("id");
    erro("carregar os seus alimentos", error);
    return ((data ?? []) as Linha[]).map((l) => ({ id: texto(l.id), dados: (l.dados ?? {}) as Record<string, unknown> }));
  },

  async salvarAlimentoDaNutri(alimento: AlimentoDaNutri) {
    const sb = exigirSupabase();
    const { error } = await sb
      .from("alimentos_da_nutri")
      .upsert({ id: alimento.id, dados: alimento.dados, atualizado_em: new Date().toISOString() });
    erro("guardar o alimento na sua conta", error);
  },

  async excluirAlimentoDaNutri(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.from("alimentos_da_nutri").delete().eq("id", id);
    erro("apagar o alimento da sua conta", error);
  },

  async enviarReceita(receitaId: string, pacienteIds: string[]) {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("receitas_enviadas").select("paciente_id").eq("receita_id", receitaId);
    erro("carregar os envios da receita", error);
    const antes = new Set((data ?? []).map((l) => texto((l as Linha).paciente_id)));
    const agora = new Set(pacienteIds);
    const sair = [...antes].filter((p) => !agora.has(p));
    const entrar = [...agora].filter((p) => !antes.has(p));
    if (sair.length) {
      const r = await sb.from("receitas_enviadas").delete().eq("receita_id", receitaId).in("paciente_id", sair);
      erro("tirar a receita de uma paciente", r.error);
    }
    if (entrar.length) {
      const r = await sb
        .from("receitas_enviadas")
        .insert(entrar.map((paciente_id) => ({ receita_id: receitaId, paciente_id })));
      erro("enviar a receita", r.error);
    }
  },

  // -- Áreas por paciente (0096) --

  async areasDoPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("pacientes").select("areas_desligadas").eq("id", pacienteId).single();
    erro("carregar as áreas da paciente", error);
    const l = (data ?? {}) as Linha;
    return Array.isArray(l.areas_desligadas) ? l.areas_desligadas.map(String) : [];
  },

  async definirAreaDoPaciente(pacienteId: string, area: string, ligada: boolean) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("definir_area_do_paciente", {
      p_paciente: pacienteId,
      p_area: area,
      p_ligada: ligada,
    });
    erro(ligada ? "ligar a área" : "desligar a área", error);
    return Array.isArray(data) ? data.map(String) : [];
  },

  // -- Agenda (0097) --

  // -- Feed de fotos e notificações (0098) --
  async diarioDeTodas(dias: number): Promise<FotoDoFeed[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("diario_de_todas", { p_dias: dias, p_limite: 300 });
    erro("carregar as fotos das pacientes", error);
    return ((data ?? []) as Linha[]).map((l) => ({
      ...paraFotoDoDiario(l),
      pacienteId: texto(l.pacienteId),
      pacienteNome: texto(l.pacienteNome),
    }));
  },
  async notificacoesDaNutri(dias: number): Promise<Notificacao[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("notificacoes_da_nutri", { p_dias: dias });
    erro("carregar as notificações", error);
    return ((data ?? []) as Linha[])
      .filter((l) => TIPOS_DE_NOTIFICACAO.includes(texto(l.tipo) as TipoDeNotificacao))
      .map((l) => ({
        tipo: texto(l.tipo) as TipoDeNotificacao,
        pacienteId: texto(l.pacienteId),
        pacienteNome: texto(l.pacienteNome),
        quando: texto(l.quando),
        detalhe: textoOuNulo(l.detalhe),
        nova: l.nova === true,
      }));
  },
  async marcarNotificacoesVistas(): Promise<void> {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("marcar_notificacoes_vistas");
    erro("marcar as notificações como vistas", error);
  },

  // -- Tour do app (0099) --
  async meuTour() {
    const sb = exigirSupabase();
    const [passos, visto] = await Promise.all([
      sb.from("tour_passos").select("*").eq("ativo", true).order("ordem"),
      sb.from("tour_vistos").select("perfil_id").limit(1),
    ]);
    erro("carregar o tour", passos.error);
    // Sem conseguir saber se ela viu, não abre: melhor não mostrar do que
    // mostrar toda vez.
    return { visto: visto.error ? true : (visto.data ?? []).length > 0, passos: ((passos.data ?? []) as Linha[]).map(paraPassoDoTour) };
  },
  async concluirTour() {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("concluir_tour");
    erro("marcar o tour como visto", error);
  },
  async passosDoTour() {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("tour_passos").select("*").order("ordem");
    erro("carregar os passos do tour", error);
    return ((data ?? []) as Linha[]).map(paraPassoDoTour);
  },
  async salvarPassoDoTour(passo: PassoDoTour) {
    const sb = exigirSupabase();
    const { error } = await sb
      .from("tour_passos")
      .update({ titulo: passo.titulo.trim(), texto: passo.texto.trim(), video_url: passo.videoUrl?.trim() || null, ativo: passo.ativo })
      .eq("id", passo.id);
    erro("salvar o passo do tour", error);
  },

  // -- Prazo do check-in (0099) --
  async prazosDosQuestionarios() {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("prazos_dos_questionarios");
    erro("carregar os prazos", error);
    return Object.fromEntries(
      ((data ?? []) as Linha[]).map((l) => [texto(l.questionarioId), l.prazoDias == null ? null : Number(l.prazoDias)]),
    );
  },
  async definirPrazoQuestionario(questionarioId: string, dias: number | null) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("definir_prazo_questionario", { p_questionario: questionarioId, p_dias: dias });
    erro("salvar o prazo", error);
  },
  async atrasosDoPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("atrasos_do_paciente", { p_paciente: pacienteId });
    erro("carregar as respostas atrasadas", error);
    return ((data ?? []) as Linha[]).map((l) => ({ questionarioId: texto(l.questionarioId), periodo: texto(l.periodo) }));
  },
  async resumoPreRetorno(pacienteId: string): Promise<ResumoPreRetorno> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("resumo_pre_retorno", { p_paciente: pacienteId });
    erro("carregar o resumo pré-retorno", error);
    const r = (data ?? {}) as Partial<ResumoPreRetorno>;
    return {
      temMarco: Boolean(r.temMarco),
      desde: r.desde ?? null,
      dias: r.dias ?? null,
      combinado: r.combinado ?? null,
      proximaConsulta: r.proximaConsulta ?? null,
      bristol: r.bristol ?? {},
      registrosComBristol: r.registrosComBristol ?? 0,
      sintomas: r.sintomas ?? {},
      reintroducao: r.reintroducao ?? [],
      restricoesNovas: r.restricoesNovas ?? [],
      metas: r.metas ?? [],
      diasComRegistro: r.diasComRegistro ?? [],
    };
  },
  // -- Medicamentos × nutrientes (0101) --
  async baseDeMedicamentos() {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("base_medicamentos").select("*").order("nome");
    erro("carregar a base de medicamentos", error);
    return ((data ?? []) as Linha[]).map(paraEntradaDaBase);
  },
  async salvarEntradaDaBase(e: Omit<EntradaDaBase, "id"> & { id?: string }) {
    const sb = exigirSupabase();
    const linha = {
      nome: e.nome.trim(),
      termos: e.termos.map((t) => t.trim()).filter(Boolean),
      nutrientes: e.nutrientes
        .map((n) => ({ nutriente: n.nutriente.trim(), fonte: n.fonte.trim() }))
        .filter((n) => n.nutriente && n.fonte),
      conferido_em: e.conferidoEm,
      anotacao: e.anotacao?.trim() || null,
    };
    const consulta = e.id
      ? sb.from("base_medicamentos").update(linha).eq("id", e.id).select().single()
      : sb.from("base_medicamentos").insert(linha).select().single();
    const { data, error } = await consulta;
    erro("salvar a entrada da base", error);
    return paraEntradaDaBase(data as Linha);
  },
  async apagarEntradaDaBase(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.from("base_medicamentos").delete().eq("id", id);
    erro("apagar a entrada da base", error);
  },
  async medicamentosDaPaciente(pacienteId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("paciente_medicamentos")
      .select("*")
      .eq("paciente_id", pacienteId)
      .order("ativo", { ascending: false })
      .order("criado_em");
    erro("carregar os medicamentos", error);
    return ((data ?? []) as Linha[]).map(paraMedicamentoDaPaciente);
  },
  async salvarMedicamentoDaPaciente(m: Omit<MedicamentoDaPaciente, "id"> & { id?: string }) {
    const sb = exigirSupabase();
    const linha = {
      paciente_id: m.pacienteId,
      nome: m.nome.trim(),
      tipo: m.tipo,
      dose: m.dose?.trim() || null,
      horario: m.horario?.trim() || null,
      desde: m.desde?.trim() || null,
      prescrito_por: m.prescritoPor?.trim() || null,
      anotacao: m.anotacao?.trim() || null,
      ativo: m.ativo,
    };
    const consulta = m.id
      ? sb.from("paciente_medicamentos").update(linha).eq("id", m.id).select().single()
      : sb.from("paciente_medicamentos").insert(linha).select().single();
    const { data, error } = await consulta;
    erro("salvar o medicamento", error);
    return paraMedicamentoDaPaciente(data as Linha);
  },
  async apagarMedicamentoDaPaciente(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.from("paciente_medicamentos").delete().eq("id", id);
    erro("apagar o medicamento", error);
  },
  async salvarRelatorioMedico(pacienteId: string, dados: DadosDoRelatorio): Promise<RelatorioGuardado> {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("relatorios_medico")
      .insert({ paciente_id: pacienteId, de: dados.de, ate: dados.ate, medico: dados.medico, dados })
      .select("id, criado_em, dados")
      .single();
    erro("guardar o relatório", error);
    const l = data as Linha;
    return { id: texto(l.id), criadoEm: texto(l.criado_em), dados: l.dados as DadosDoRelatorio };
  },
  async relatoriosMedicoDe(pacienteId: string): Promise<RelatorioGuardado[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb
      .from("relatorios_medico")
      .select("id, criado_em, dados")
      .eq("paciente_id", pacienteId)
      .order("criado_em", { ascending: false });
    erro("carregar os relatórios", error);
    return ((data ?? []) as Linha[]).map((l) => ({ id: texto(l.id), criadoEm: texto(l.criado_em), dados: l.dados as DadosDoRelatorio }));
  },

  async marcasQuemEsfriou(): Promise<Record<string, MarcaDoOi>> {
    const sb = exigirSupabase();
    const { data, error } = await sb.from("marcas_quem_esfriou").select("paciente_id, como, assinatura, em");
    erro("carregar as marcas de quem esfriou", error);
    const saida: Record<string, MarcaDoOi> = {};
    for (const l of (data ?? []) as { paciente_id: string; como: string; assinatura: string; em: string }[]) {
      if (l.como !== "feito" && l.como !== "ignorado") continue;
      saida[l.paciente_id] = { como: l.como, assinatura: l.assinatura, em: l.em };
    }
    return saida;
  },

  async marcarQuemEsfriou(pacienteId: string, marca: MarcaDoOi | null) {
    const sb = exigirSupabase();
    if (!marca) {
      const { error } = await sb.from("marcas_quem_esfriou").delete().eq("paciente_id", pacienteId);
      erro("desmarcar", error);
      return;
    }
    const { error } = await sb.from("marcas_quem_esfriou").upsert(
      { paciente_id: pacienteId, como: marca.como, assinatura: marca.assinatura, em: marca.em, atualizado_em: new Date().toISOString() },
      { onConflict: "paciente_id" },
    );
    erro("marcar", error);
  },

  async quemEsfriou(): Promise<PacienteQueEsfriou[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("quem_esfriou");
    erro("carregar quem esfriou", error);
    return ((data ?? []) as Linha[]).map((l) => {
      const r = l.reintroducao as Linha | null;
      return {
        id: texto(l.id),
        nome: texto(l.nome),
        telefone: textoOuNulo(l.telefone),
        comAcesso: l.comAcesso === true,
        ultimoRegistro: textoOuNulo(l.ultimoRegistro),
        checkins: ((l.checkins ?? []) as Linha[]).map((c) => ({ titulo: texto(c.titulo), venceuEm: texto(c.venceuEm) })),
        reintroducao: r
          ? { emTeste: Array.isArray(r.emTeste) ? r.emTeste.map(texto) : [], ultimoRastreio: textoOuNulo(r.ultimoRastreio) }
          : null,
        cobrancas: ((l.cobrancas ?? []) as Linha[]).map((c) => ({
          id: texto(c.id),
          competencia: texto(c.competencia),
          valor: numero(c.valor),
          vencimento: texto(c.vencimento),
        })),
        semRetorno: l.semRetorno === true,
        ultimaConsulta: textoOuNulo(l.ultimaConsulta),
      };
    });
  },

  // -- Lixeira de 30 dias (0102) --
  async lixeiraDoRegistro(registroId: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("lixeira_ultimo", { p_registro: registroId });
    erro("achar o item na lixeira", error);
    return textoOuNulo(data);
  },
  async itensDaLixeira(): Promise<ItemDaLixeira[]> {
    const sb = exigirSupabase();
    const vencidos = await sb.rpc("lixeira_limpar_vencidos");
    if (!vencidos.error) await removerArquivosDaLixeira(vencidos.data);
    const { data, error } = await sb.rpc("lixeira_itens");
    erro("abrir a lixeira", error);
    return ((data ?? []) as Linha[]).map((l) => ({
      id: texto(l.id),
      tipo: texto(l.tipo) as TipoNaLixeira,
      titulo: texto(l.titulo),
      detalhe: textoOuNulo(l.detalhe),
      apagadoEm: texto(l.apagadoEm),
      diasRestantes: numero(l.diasRestantes),
    }));
  },
  async restaurarDaLixeira(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.rpc("lixeira_restaurar", { p_id: id });
    erro("restaurar", error);
  },
  async apagarDaLixeiraDeVez(id: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("lixeira_apagar_de_vez", { p_id: id });
    erro("apagar de vez", error);
    await removerArquivosDaLixeira(data);
  },
  async esvaziarLixeira(confirmacao: string) {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("lixeira_esvaziar", { p_confirmacao: confirmacao });
    erro("esvaziar a lixeira", error);
    await removerArquivosDaLixeira(data);
  },
  async meusPrazos(): Promise<PrazoDoCheckin[]> {
    const sb = exigirSupabase();
    const { data, error } = await sb.rpc("meus_prazos");
    erro("carregar o prazo do check-in", error);
    return ((data ?? []) as Linha[]).map((l) => ({
      questionarioId: texto(l.questionarioId),
      prazoDias: l.prazoDias == null ? null : Number(l.prazoDias),
      venceEm: textoOuNulo(l.venceEm),
      atrasados: Array.isArray(l.atrasados) ? (l.atrasados as unknown[]).map(String) : [],
    }));
  },

  async agendaDoPeriodo(de: string, ate: string) {
    const sb = exigirSupabase();
    const [eventos, consultas] = await Promise.all([
      // Os que caem no período e os que se repetem e começaram antes (0099):
      // a grade de dezembro tem de mostrar o treino criado em novembro.
      sb
        .from("agenda_eventos")
        .select("*")
        .lte("data", ate)
        .or(`data.gte.${de},and(repete.neq.nao,or(repete_ate.is.null,repete_ate.gte.${de}))`)
        .order("data")
        .order("hora_inicio"),
      sb
        .from("consultas")
        .select("id, paciente_id, data, hora, tipo, status, pacientes(nome)")
        .gte("data", de)
        .lte("data", ate),
    ]);
    erro("carregar a agenda", eventos.error);
    erro("carregar as consultas da agenda", consultas.error);
    const hora = (v: unknown) => (v ? String(v).slice(0, 5) : null);
    return {
      eventos: ((eventos.data ?? []) as Linha[]).map(
        (l): EventoAgenda => ({
          id: texto(l.id),
          titulo: texto(l.titulo),
          tipo: texto(l.tipo) as TipoDeEvento,
          data: texto(l.data),
          horaInicio: hora(l.hora_inicio),
          horaFim: hora(l.hora_fim),
          local: (l.local as string | null) || null,
          observacao: (l.observacao as string | null) || null,
          pacienteId: (l.paciente_id as string | null) || null,
          repete: (["semanal", "quinzenal", "mensal"].includes(texto(l.repete)) ? texto(l.repete) : "nao") as Repeticao,
          diasSemana: Array.isArray(l.dias_semana) ? (l.dias_semana as unknown[]).map(Number) : [],
          repeteAte: textoOuNulo(l.repete_ate),
          excecoes: Array.isArray(l.excecoes) ? (l.excecoes as unknown[]).map(String) : [],
        }),
      ),
      consultas: ((consultas.data ?? []) as Linha[]).map((l): ConsultaNaAgenda => {
        const p = l.pacientes as { nome?: unknown } | { nome?: unknown }[] | null;
        const nome = Array.isArray(p) ? p[0]?.nome : p?.nome;
        return {
          id: texto(l.id),
          pacienteId: texto(l.paciente_id),
          pacienteNome: nome ? String(nome) : "Paciente",
          data: texto(l.data),
          hora: hora(l.hora),
          tipo: texto(l.tipo) as ConsultaNaAgenda["tipo"],
          status: texto(l.status) as ConsultaNaAgenda["status"],
        };
      }),
    };
  },

  async salvarEventoDaAgenda(evento: EventoParaSalvar) {
    const sb = exigirSupabase();
    const linha = {
      titulo: evento.titulo.trim(),
      tipo: evento.tipo,
      data: evento.data,
      // Em branco é o dia inteiro: nulo, nunca "00:00".
      hora_inicio: evento.horaInicio || null,
      hora_fim: evento.horaInicio ? evento.horaFim || null : null,
      local: evento.local?.trim() || null,
      observacao: evento.observacao?.trim() || null,
      paciente_id: evento.pacienteId || null,
      repete: evento.repete,
      dias_semana: evento.repete === "semanal" ? evento.diasSemana : [],
      repete_ate: evento.repete === "nao" ? null : evento.repeteAte || null,
      excecoes: evento.repete === "nao" ? [] : evento.excecoes,
    };
    const { data, error } = evento.id
      ? await sb.from("agenda_eventos").update(linha).eq("id", evento.id).select("id").single()
      : await sb.from("agenda_eventos").insert(linha).select("id").single();
    erro("salvar o compromisso", error);
    return { id: texto((data as Linha | null)?.id) };
  },

  async apagarEventoDaAgenda(id: string) {
    const sb = exigirSupabase();
    const { error } = await sb.from("agenda_eventos").delete().eq("id", id);
    erro("apagar o compromisso", error);
  },
};

const CATEGORIAS_VALIDAS: CategoriaReceita[] = ["cafe", "lanche", "almoco_jantar", "doce", "outros"];

/** Linha do banco → receita. Tolerante: um campo estragado não derruba a Cozinha inteira. */
function paraReceita(bruta: unknown): Receita {
  const l = (bruta ?? {}) as Linha;
  const categoria = CATEGORIAS_VALIDAS.includes(l.categoria as CategoriaReceita) ? (l.categoria as CategoriaReceita) : "outros";
  const ingredientes = (Array.isArray(l.ingredientes) ? l.ingredientes : [])
    .filter((i): i is Linha => i !== null && typeof i === "object")
    .map((i) => ({
      texto: texto(i.texto),
      alimentoId: textoOuNulo(i.alimentoId),
      alimentoNome: textoOuNulo(i.alimentoNome),
      fonte: textoOuNulo(i.fonte),
      gramas: typeof i.gramas === "number" && Number.isFinite(i.gramas) ? i.gramas : null,
    }));
  const n = l.numeros && typeof l.numeros === "object" ? (l.numeros as NumerosDaReceita) : null;
  return {
    id: texto(l.id),
    titulo: texto(l.titulo),
    categoria,
    minutos: typeof l.minutos === "number" ? l.minutos : null,
    porcoes: Number(l.porcoes) > 0 ? Number(l.porcoes) : 1,
    tags: Array.isArray(l.tags) ? l.tags.map(String) : [],
    ingredientes,
    preparo: Array.isArray(l.preparo) ? l.preparo.map(String).filter((p) => p.trim()) : [],
    dica: textoOuNulo(l.dica),
    numeros: n && n.total && typeof n.total === "object" ? n : null,
    publicada: l.publicada === true,
    atualizadoEm: texto(l.atualizado_em),
  };
}

const REFEICOES_VALIDAS: RefeicaoDoDiario[] = [
  "cafe", "lanche_manha", "almoco", "lanche_tarde", "jantar", "ceia", "outro",
];

const TIPOS_DE_NOTIFICACAO: TipoDeNotificacao[] = [
  "rastreio", "foto", "checkin", "treino", "cardio", "meta", "mensagem", "desafio", "exame", "viagem",
];

/**
 * Os arquivos de um item apagado de vez (exame, foto do diário). Falhar aqui
 * não desfaz o apagar: no pior caso sobra um arquivo sem dono no
 * armazenamento, que é o que já acontecia antes da lixeira.
 */
async function removerArquivosDaLixeira(arquivos: unknown) {
  const sb = exigirSupabase();
  const porBalde = new Map<string, string[]>();
  for (const a of Array.isArray(arquivos) ? (arquivos as Linha[]) : []) {
    const balde = texto(a.balde);
    const caminho = texto(a.caminho);
    if (balde && caminho) porBalde.set(balde, [...(porBalde.get(balde) ?? []), caminho]);
  }
  for (const [balde, caminhos] of porBalde) {
    try {
      await sb.storage.from(balde).remove(caminhos);
    } catch {
      // segue: o registro já foi apagado de vez
    }
  }
}

function paraEntradaDaBase(l: Linha): EntradaDaBase {
  return {
    id: texto(l.id),
    nome: texto(l.nome),
    termos: Array.isArray(l.termos) ? l.termos.map(texto).filter(Boolean) : [],
    nutrientes: Array.isArray(l.nutrientes)
      ? (l.nutrientes as Linha[]).map((n) => ({ nutriente: texto(n.nutriente), fonte: texto(n.fonte) }))
      : [],
    conferidoEm: textoOuNulo(l.conferido_em),
    anotacao: textoOuNulo(l.anotacao),
  };
}

function paraMedicamentoDaPaciente(l: Linha): MedicamentoDaPaciente {
  const tipo = texto(l.tipo);
  return {
    id: texto(l.id),
    pacienteId: texto(l.paciente_id),
    nome: texto(l.nome),
    tipo: tipo === "suplemento" || tipo === "fitoterapico" ? tipo : "medicamento",
    dose: textoOuNulo(l.dose),
    horario: textoOuNulo(l.horario),
    desde: textoOuNulo(l.desde),
    prescritoPor: textoOuNulo(l.prescrito_por),
    anotacao: textoOuNulo(l.anotacao),
    ativo: l.ativo !== false,
  };
}

function paraPassoDoTour(l: Linha): PassoDoTour {
  return {
    id: texto(l.id),
    ordem: numero(l.ordem),
    area: textoOuNulo(l.area),
    titulo: texto(l.titulo),
    texto: texto(l.texto),
    videoUrl: textoOuNulo(l.video_url),
    ativo: l.ativo !== false,
  };
}

function paraFotoDoDiario(l: Linha): FotoDoDiario {
  const r = texto(l.refeicao) as RefeicaoDoDiario;
  return {
    id: texto(l.id),
    caminho: texto(l.caminho),
    refeicao: REFEICOES_VALIDAS.includes(r) ? r : "outro",
    legenda: textoOuNulo(l.legenda),
    data: texto(l.data),
    curtida: l.curtida === true,
    criadoEm: texto(l.criadoEm),
  };
}

/**
 * O que a tela digitou, virando número para o banco.
 *
 * Vírgula vira ponto — ela escreve "3,2 km", não "3.2". E campo em branco
 * vai NULO, nunca zero: os dois significam coisas diferentes, e o banco
 * guarda a diferença.
 */
function aNumero(v: string): number | null {
  return numeroDeTexto(v);
}

/**
 * Número ou nulo, NUNCA zero por engano.
 *
 * `Number(null)` é 0 em JavaScript. Passando por aqui, um exercício sem
 * carga viraria um exercício de zero quilo — e zero soma como peso numa
 * conta de volume, enquanto "não tem carga" não soma nada.
 */
function numeroOuNulo(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * Texto de campo para número, ou nulo.
 *
 * Em branco é NULO e não zero — a regra de sempre. E vírgula vira ponto:
 * ela digita "1,5" porque é assim que se escreve em português, e
 * `Number("1,5")` é `NaN`.
 */
function numeroOuNuloDeTexto(v: string): number | null {
  return numeroDeTexto(v ?? "");
}

function lerConsulta(linha: Linha): Consulta {
  return {
    id: texto(linha.id),
    data: texto(linha.data),
    hora: textoOuNulo(linha.hora),
    tipo: linha.tipo === "primeira" ? "primeira" : "retorno",
    status: ["agendada", "concluida", "faltou", "cancelada"].includes(texto(linha.status))
      ? (texto(linha.status) as Consulta["status"])
      : "agendada",
    resumo: textoOuNulo(linha.resumo),
    observacoes: textoOuNulo(linha.observacoes),
  };
}

function lerPanorama(linha: Linha): PanoramaDoPaciente {
  const consulta = (v: unknown) => {
    const c = (v ?? null) as Linha | null;
    return c && c.data ? { data: texto(c.data), hora: textoOuNulo(c.hora), tipo: texto(c.tipo) } : null;
  };
  const ultima = (linha.ultimaConsulta ?? null) as Linha | null;

  return {
    id: texto(linha.id),
    nome: texto(linha.nome),
    email: texto(linha.email),
    condicao: textoOuNulo(linha.condicao),
    fase: textoOuNulo(linha.fase),
    faseDesde: textoOuNulo(linha.faseDesde),
    situacao: texto(linha.situacao) as PanoramaDoPaciente["situacao"],
    dataInicio: textoOuNulo(linha.dataInicio),
    dataFim: textoOuNulo(linha.dataFim),
    diasRestantes: numeroOuNulo(linha.diasRestantes),
    proximaConsulta: consulta(linha.proximaConsulta),
    ultimaConsulta:
      ultima && ultima.data
        ? { data: texto(ultima.data), tipo: texto(ultima.tipo), resumo: textoOuNulo(ultima.resumo) }
        : null,
    ultimoRegistro: textoOuNulo(linha.ultimoRegistro),
    pesoInicial: numeroOuNulo(linha.pesoInicial),
    pesoAtual: numeroOuNulo(linha.pesoAtual),
    metas: ((linha.metas ?? []) as Linha[]).map(lerMeta),
  };
}

function lerMeta(linha: Linha): Meta {
  return {
    id: texto(linha.id),
    titulo: texto(linha.titulo),
    descricao: textoOuNulo(linha.descricao),
    categoria: textoOuNulo(linha.categoria),
    frequencia: linha.frequencia === "semanal" ? "semanal" : "diaria",
    alvo: numeroOuNulo(linha.alvo),
    unidade: textoOuNulo(linha.unidade),
    inicio: texto(linha.inicio),
    prazo: textoOuNulo(linha.prazo),
    status: ["ativa", "pausada", "concluida", "cancelada"].includes(texto(linha.status))
      ? (texto(linha.status) as Meta["status"])
      : "ativa",
    registros: ((linha.registros ?? []) as Linha[]).map((r) => ({
      id: texto(r.id),
      data: texto(r.data),
      quantidade: numeroOuNulo(r.quantidade),
      observacao: textoOuNulo(r.observacao),
    })),
  };
}

function lerTreino(linha: Linha): Treino {
  return {
    id: texto(linha.id),
    nome: texto(linha.nome),
    rotulo: textoOuNulo(linha.rotulo),
    observacao: textoOuNulo(linha.observacao),
    ativo: linha.ativo === true,
    // Sem `origem` na resposta — a lista da nutricionista antes da 0032 —
    // o treino é dela: é o que era verdade para tudo que já existia.
    origem: linha.origem === "paciente" ? "paciente" : "nutricionista",
    podeEditar: linha.podeEditar === true,
    exercicios: ((linha.exercicios ?? []) as Linha[]).map((e, i) => ({
      id: texto(e.id),
      nome: texto(e.nome),
      ordem: numeroOuNulo(e.ordem) ?? i,
      seriesPlanejadas: numeroOuNulo(e.seriesPlanejadas),
      repeticoesMin: numeroOuNulo(e.repeticoesMin),
      repeticoesMax: numeroOuNulo(e.repeticoesMax),
      observacao: textoOuNulo(e.observacao),
      videoUrl: textoOuNulo(e.videoUrl),
      faixas: (Array.isArray(e.faixas) ? e.faixas : []).map((f: Linha) => ({
        tipo: texto(f.tipo),
        series: numeroOuNulo(f.series) ?? 0,
        repMin: numeroOuNulo(f.repMin),
        repMax: numeroOuNulo(f.repMax),
        metodo: textoOuNulo(f.metodo),
      })),
      trocas: (Array.isArray(e.trocas) ? e.trocas : [])
        .map((t: Linha) => ({ nome: texto(t.nome).trim(), videoUrl: textoOuNulo(t.videoUrl) }))
        .filter((t: { nome: string }) => t.nome !== ""),
      bisetComProximo: e.bisetComProximo === true,
    })),
  };
}

function lerSessao(linha: Linha): SessaoDeTreino {
  return {
    id: texto(linha.id),
    data: texto(linha.data),
    treinoId: textoOuNulo(linha.treinoId),
    observacao: textoOuNulo(linha.observacao),
    duracaoMin: numeroOuNulo(linha.duracaoMin),
    series: ((linha.series ?? []) as Linha[]).map((s, i) => ({
      id: texto(s.id),
      exercicioId: textoOuNulo(s.exercicioId),
      exercicioNome: texto(s.exercicioNome),
      numero: numeroOuNulo(s.numero) ?? i + 1,
      carga: numeroOuNulo(s.carga),
      repeticoes: numeroOuNulo(s.repeticoes),
      observacao: textoOuNulo(s.observacao),
    })),
  };
}

/**
 * O banco devolve a linha inteira; a tela quer os nomes do app.
 *
 * O conteúdo vem como veio — é documento dela, e mexer nele aqui seria mudar
 * a dieta de alguém no meio do caminho.
 */
function paraProtocolo(linha: Linha | null | undefined): Protocolo | null {
  if (!linha) return null;
  return {
    id: texto(linha.id),
    pacienteId: texto(linha.paciente_id ?? ""),
    titulo: texto(linha.titulo),
    conteudo: (linha.conteudo as ConteudoProtocolo | null) ?? CONTEUDO_VAZIO,
    ajustes: textoOuNulo(linha.ajustes),
    situacao: (linha.situacao as Protocolo["situacao"]) ?? "rascunho",
    versao: numero(linha.versao),
    atualizadoEm: texto(linha.atualizado_em),
    publicadoEm: textoOuNulo(linha.publicado_em),
  };
}


function paraCobranca(l: Linha): Cobranca {
  return {
    id: texto(l.id),
    pacienteId: texto(l.pacienteId),
    paciente: texto(l.paciente),
    telefone: textoOuNulo(l.telefone),
    email: textoOuNulo(l.email),
    lembradaEm: textoOuNulo(l.lembradaEm),
    lembretes: numero(l.lembretes),
    competencia: texto(l.competencia),
    valor: numero(l.valor),
    vencimento: texto(l.vencimento),
    status: texto(l.status) as StatusCobranca,
    situacao: texto(l.situacao) as SituacaoCobranca,
    pagoEm: textoOuNulo(l.pagoEm),
    forma: textoOuNulo(l.forma),
    observacao: textoOuNulo(l.observacao),
  };
}


function paraExame(l: Linha): Exame {
  return {
    id: texto(l.id),
    caminho: texto(l.caminho),
    nome: texto(l.nome),
    tipo: texto(l.tipo),
    tamanho: numero(l.tamanho),
    data: textoOuNulo(l.data),
    descricao: textoOuNulo(l.descricao),
    origem: texto(l.origem) === "paciente" ? "paciente" : "nutricionista",
    criadoEm: texto(l.criadoEm),
  };
}

function paraMarcador(l: Linha): MarcadorExame {
  return {
    id: texto(l.id),
    codigo: texto(l.codigo),
    nome: texto(l.nome),
    valor: numero(l.valor),
    unidade: texto(l.unidade),
    refMin: l.refMin != null ? numero(l.refMin) : null,
    refMax: l.refMax != null ? numero(l.refMax) : null,
  };
}


function paraRecebimento(l: Linha): Recebimento {
  return {
    id: texto(l.id),
    pacienteId: textoOuNulo(l.pacienteId),
    paciente: textoOuNulo(l.paciente),
    cobrancaId: textoOuNulo(l.cobrancaId),
    deCobranca: l.deCobranca === true,
    descricao: textoOuNulo(l.descricao),
    valor: numero(l.valor),
    data: texto(l.data),
    forma: texto(l.forma) as FormaDePagamento,
    observacao: textoOuNulo(l.observacao),
  };
}

function paraFonte(l: Linha): FonteDoCerebro {
  const t = texto(l.tipo);
  return {
    id: texto(l.id),
    titulo: texto(l.titulo),
    fonte: textoOuNulo(l.fonte),
    tipo: t === "pdf" ? "pdf" : "texto",
    caminho: textoOuNulo(l.caminho),
    tamanho: numero(l.tamanho),
    trechos: numero(l.trechos),
    comEmbedding: numero(l.comEmbedding),
    criadoEm: texto(l.criadoEm),
  };
}

function paraTrechoCitado(l: Linha): TrechoCitado {
  const t: TrechoCitado = {
    id: texto(l.id),
    fonteId: texto(l.fonteId),
    titulo: texto(l.titulo),
    fonte: textoOuNulo(l.fonte),
    ordem: numero(l.ordem),
    trecho: texto(l.trecho),
  };
  if (typeof l.distancia === "number") t.distancia = l.distancia;
  if (typeof l.peso === "number") t.peso = l.peso;
  return t;
}

function paraSugestao(l: Linha): SugestaoDoCerebro {
  const fb = texto(l.feedback);
  return {
    id: texto(l.id),
    pergunta: texto(l.pergunta),
    resposta: textoOuNulo(l.resposta),
    citacoes: Array.isArray(l.citacoes) ? (l.citacoes as Linha[]).map(paraTrechoCitado) : [],
    feedback: fb === "aceita" || fb === "editada" || fb === "rejeitada" ? fb : null,
    condutaFinal: textoOuNulo(l.condutaFinal),
    motivo: textoOuNulo(l.motivo),
    criadoEm: texto(l.criadoEm),
    respondidoEm: textoOuNulo(l.respondidoEm),
  };
}

function paraEstadoDoTermo(dado: unknown): EstadoDoTermo {
  const d = (dado ?? {}) as { versao?: number; aceito?: boolean; aceitoEm?: string | null; boasVindasVistas?: boolean };
  return {
    versao: Number(d.versao ?? 0),
    aceito: Boolean(d.aceito),
    aceitoEm: d.aceitoEm ?? null,
    boasVindasVistas: Boolean(d.boasVindasVistas),
  };
}

async function listarPedidosLgpd(): Promise<PedidoLgpd[]> {
  const sb = exigirSupabase();
  const { data, error } = await sb
    .from("pedidos_lgpd")
    .select("id, paciente_id, paciente_nome, motivo, criado_em, atendido_em")
    .order("criado_em", { ascending: false });
  erro("ler os pedidos de exclusão", error);
  return (data ?? []).map((l) => ({
    id: texto(l.id),
    pacienteId: textoOuNulo(l.paciente_id),
    pacienteNome: texto(l.paciente_nome),
    motivo: textoOuNulo(l.motivo),
    criadoEm: texto(l.criado_em),
    atendidoEm: textoOuNulo(l.atendido_em),
  }));
}

