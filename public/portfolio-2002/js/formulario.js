/* =====================================================
   formulario.js - Validacao dos formularios
   (Livro de Visitas e Fale Conosco)
   ATENCAO: este site nao tem CGI, entao nada e gravado
   nem enviado. Os formularios sao demonstrativos.
   ===================================================== */

function vazio(texto) {
	var i;
	for (i = 0; i < texto.length; i++) {
		if (texto.charAt(i) != " ") return false;
	}
	return true;
}

function emailValido(email) {
	var arroba = email.indexOf("@");
	var ponto = email.lastIndexOf(".");
	if (arroba < 1) return false;
	if (ponto < arroba + 2) return false;
	if (ponto == email.length - 1) return false;
	if (email.indexOf(" ") != -1) return false;
	return true;
}

/* Contador de caracteres do textarea */
function contarCaracteres(campo, mostrador, maximo) {
	if (campo.value.length > maximo) {
		campo.value = campo.value.substring(0, maximo);
	}
	mostrador.value = maximo - campo.value.length;
}

/* ---------- Livro de Visitas ---------- */
function validarLivro(f) {
	if (vazio(f.nome.value)) {
		alert("Por favor, preencha o seu nome.");
		f.nome.focus();
		return false;
	}
	if (!vazio(f.email.value) && !emailValido(f.email.value)) {
		alert("O e-mail digitado não parece válido.\nExemplo: fulano@provedor.com.br");
		f.email.focus();
		return false;
	}
	if (f.recado.value.length < 10) {
		alert("Escreva um recado com pelo menos 10 caracteres.");
		f.recado.focus();
		return false;
	}
	alert("Obrigado pelo recado, " + f.nome.value + "!\n\nAVISO: este livro de visitas é só uma demonstração.\nComo este site não tem CGI, o seu recado NÃO foi gravado.");
	f.reset();
	return false;
}

/* ---------- Fale Conosco ---------- */
function validarContato(f) {
	var i;
	var tipo = "";

	if (vazio(f.nome.value)) {
		alert("Por favor, preencha o seu nome.");
		f.nome.focus();
		return false;
	}
	if (!emailValido(f.email.value)) {
		alert("Por favor, digite um e-mail válido.\nExemplo: fulano@provedor.com.br");
		f.email.focus();
		return false;
	}
	if (f.assunto.selectedIndex == 0) {
		alert("Escolha o assunto da mensagem.");
		f.assunto.focus();
		return false;
	}
	for (i = 0; i < f.tipo.length; i++) {
		if (f.tipo[i].checked) tipo = f.tipo[i].value;
	}
	if (tipo == "") {
		alert("Diga como prefere ser respondido.");
		return false;
	}
	if (f.mensagem.value.length < 10) {
		alert("Escreva uma mensagem com pelo menos 10 caracteres.");
		f.mensagem.focus();
		return false;
	}

	var resumo = "Confira os dados da sua mensagem:\n\n";
	resumo += "Nome: " + f.nome.value + "\n";
	resumo += "E-mail: " + f.email.value + "\n";
	resumo += "Assunto: " + f.assunto.options[f.assunto.selectedIndex].text + "\n";
	resumo += "Responder por: " + tipo + "\n";
	resumo += "Receber novidades: " + (f.novidades.checked ? "sim" : "não") + "\n";
	resumo += "Mensagem: " + f.mensagem.value.length + " caracteres\n\n";
	resumo += "Deseja enviar?";

	if (confirm(resumo)) {
		alert("AVISO: este formulário é só uma demonstração.\nComo este site não tem CGI, NADA foi enviado.\n\nPara falar comigo, use o e-mail que aparece na página.");
		f.reset();
		f.restantes.value = 500;
	}
	return false;
}
