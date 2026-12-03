/** @type {import('next').NextConfig} */

// O portfólio de public/portfolio-2002/ é escrito em ISO-8859-1 (como em 2002). O Next manda
// "charset=UTF-8" para todo arquivo estático, e o cabeçalho HTTP vale mais que a <meta> da página;
// estas regras mandam o charset certo no next dev / next start. (Com output: "export" os
// cabeçalhos não vão para a pasta out/: lá quem decide é o servidor, e a <meta> vale.)
const latin1 = (source, tipo) => ({ source, headers: [{ key: "Content-Type", value: `${tipo}; charset=iso-8859-1` }] });

const nextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  async headers() {
    return [
      latin1("/portfolio-2002/:arquivo*.htm", "text/html"),
      latin1("/portfolio-2002/js/:arquivo*.js", "application/javascript"),
      latin1("/portfolio-2002/css/:arquivo*.css", "text/css"),
    ];
  },
};
export default nextConfig;
