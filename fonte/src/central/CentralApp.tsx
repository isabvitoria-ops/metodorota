import { MinhasMedidas } from "./pages/MinhasMedidas";
import { useEffect } from "react";
import { ComArea, PortaDaViagem } from "./components/ComArea";
import { Cozinha, ReceitaDetalhe } from "./pages/Cozinha";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { NavPrincipal } from "./components/NavPrincipal";
import { Home } from "./pages/Home";
import { TrocaInteligente } from "./pages/TrocaInteligente";
import { ComerFora } from "./pages/ComerFora";
import { Ferias } from "./pages/Ferias";
import { CategoriaDetalhe } from "./pages/CategoriaDetalhe";
import { EstabelecimentoDetalhe } from "./pages/EstabelecimentoDetalhe";
import { Desafio } from "./pages/Desafio";
import { Rastreabilidade } from "./pages/Rastreabilidade";
import { FodmapSemaforo } from "./pages/FodmapSemaforo";
import { Hidratacao } from "./pages/Hidratacao";
import { Restricoes } from "./pages/Restricoes";
import { Bristol } from "./pages/Bristol";
import { Habitos } from "./pages/Habitos";
import { DiarioDeFotosPagina } from "@/central/pages/DiarioDeFotos";
import { Protocolo } from "./pages/Protocolo";
// Rolê no Mercado — escondido até as fotos individuais ficarem prontas
// import { Mercado } from "./pages/Mercado";
import { Avaliacao } from "./pages/Avaliacao";
import { Metas } from "./pages/Metas";
import { Treino } from "./pages/Treino";
import { Documentos } from "./pages/Documentos";
import { Busca } from "./pages/Busca";
import { FaixaDemonstracao } from "./components/FaixaDemonstracao";
import { FaixaAdmin } from "./components/FaixaAdmin";
import { rotas } from "./rotas";
import { Questionarios } from "@/central/pages/Questionarios";
import { InstalarPagina } from "@/central/pages/InstalarPagina";
import { Viagem } from "@/central/pages/Viagem";

/**
 * A Central do paciente — a casca.
 *
 * Monta a navegação e as rotas; nenhuma regra de negócio passa por aqui. As
 * telas ficam em `pages/`, os dados em `dados/` e as contas em `utils/`.
 */
export function CentralApp() {
  const { pathname } = useLocation();

  // Navegar entre telas começa no topo, como num app — sem isto o celular
  // mantém a rolagem da tela anterior e a nova parece cortada.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <div className="central">
      <div className="c-casca">
        <FaixaDemonstracao />
        <FaixaAdmin />
        <Routes>
          <Route index element={<Home />} />
          <Route path="protocolo" element={<Protocolo />} />
          <Route path="medidas" element={<MinhasMedidas />} />
          <Route path="cozinha" element={<ComArea chave="cozinha"><Cozinha /></ComArea>} />
          <Route path="cozinha/:receitaId" element={<ComArea chave="cozinha"><ReceitaDetalhe /></ComArea>} />
          {/* Rolê no Mercado — escondido até as fotos individuais ficarem prontas */}
          {/* <Route path="mercado" element={<Mercado />} /> */}
          <Route path="avaliacao" element={<ComArea chave="avaliacao"><Avaliacao /></ComArea>} />
          <Route path="evolucao" element={<Treino />} />
          <Route path="metas" element={<ComArea chave="metas"><Metas /></ComArea>} />
          <Route path="questionarios" element={<ComArea chave="checkin"><Questionarios /></ComArea>} />
          <Route path="documentos" element={<ComArea chave="documentos"><Documentos /></ComArea>} />
          <Route path="trocas" element={<ComArea chave="trocas"><TrocaInteligente /></ComArea>} />
          {/* A tabela de substituições saiu da Central: a Troca Inteligente faz
              o mesmo trabalho e duas portas para a mesma coisa confundiam. O
              caminho fica de pé para não quebrar link já enviado nem item que
              a paciente tenha guardado. */}
          <Route path="substituicoes" element={<Navigate to={rotas.trocas} replace />} />
          <Route path="substituicoes/:grupoId" element={<Navigate to={rotas.trocas} replace />} />
          <Route path="comer-fora" element={<ComArea chave="comer_fora"><ComerFora /></ComArea>} />
          <Route path="ferias" element={<Ferias />} />
          <Route path="comer-fora/:categoriaId" element={<ComArea chave="comer_fora"><CategoriaDetalhe /></ComArea>} />
          <Route
            path="comer-fora/:categoriaId/:estabelecimentoId"
            element={<ComArea chave="comer_fora"><EstabelecimentoDetalhe /></ComArea>}
          />
          <Route path="desafio" element={<Desafio />} />
          <Route path="rastreabilidade" element={<Rastreabilidade />} />
          <Route path="fodmap" element={<FodmapSemaforo />} />
          <Route path="agua" element={<Navigate to={rotas.hidratacao} replace />} />
          <Route path="hidratacao" element={<ComArea chave="hidratacao"><Hidratacao /></ComArea>} />
          <Route path="restricoes" element={<Restricoes />} />
          <Route path="fibras" element={<Navigate to={rotas.habitos} replace />} />
          <Route path="bristol" element={<Bristol />} />
          <Route path="habitos" element={<ComArea chave="habitos"><Habitos /></ComArea>} />
          <Route path="viagem" element={<PortaDaViagem><Viagem /></PortaDaViagem>} />
          <Route path="diario" element={<ComArea chave="diario"><DiarioDeFotosPagina /></ComArea>} />
          <Route path="busca" element={<ComArea chave="busca"><Busca /></ComArea>} />
          <Route path="instalar" element={<InstalarPagina />} />
          <Route path="*" element={<Navigate to={rotas.home} replace />} />
        </Routes>
        <NavPrincipal />
      </div>
    </div>
  );
}
