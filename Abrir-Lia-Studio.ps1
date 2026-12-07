# Abrir-Lia-Studio.ps1
# Sobe um servidor local (sem instalar nada) e abre o Lia Studio no navegador.
# Usa apenas o PowerShell do Windows (compativel com PowerShell 2.0 / Windows 7+).

$ErrorActionPreference = 'Stop'

$raiz = Split-Path -Parent $MyInvocation.MyCommand.Definition
$indice = Join-Path $raiz 'index.html'

if (-not (Test-Path -LiteralPath $indice)) {
    Write-Host ''
    Write-Host '  ERRO: index.html nao encontrado nesta pasta.' -ForegroundColor Red
    Write-Host '  Coloque este arquivo na mesma pasta do index.html e tente de novo.'
    Write-Host ''
    exit 1
}

# porta: 8788 ou a proxima livre; pode ser forcada com a variavel LIA_PORTA
$porta = 8788
if ($env:LIA_PORTA) {
    $porta = [int]$env:LIA_PORTA
}

$ip = [System.Net.IPAddress]::Loopback
$servidor = $null
$tentativa = 0
while ($tentativa -lt 20) {
    try {
        $servidor = New-Object System.Net.Sockets.TcpListener -ArgumentList $ip, $porta
        $servidor.Start()
        break
    } catch {
        $porta = $porta + 1
        $tentativa = $tentativa + 1
        $servidor = $null
    }
}

if (-not $servidor) {
    Write-Host ''
    Write-Host '  ERRO: nao encontrei uma porta livre (8788 a 8807).' -ForegroundColor Red
    Write-Host ''
    exit 1
}

# usa 'localhost' (e nao 127.0.0.1): evita cache/service worker antigo desse endereco
$url = 'http://localhost:' + $porta + '/#episodio'

Write-Host ''
Write-Host '  ==========================================' -ForegroundColor DarkCyan
Write-Host '   Lia Studio - servidor local' -ForegroundColor Cyan
Write-Host '  ==========================================' -ForegroundColor DarkCyan
Write-Host ('   Pasta.....: ' + $raiz)
Write-Host ('   Endereco..: ' + $url)
Write-Host ''
Write-Host '   Feche esta janela (ou Ctrl+C) para parar.' -ForegroundColor DarkGray
Write-Host '   Se a pagina abrir errada (outro app em cache), use Ctrl+Shift+R' -ForegroundColor DarkGray
Write-Host '   ou limpe os dados do site. Aqui nao existe /api: so arquivos.' -ForegroundColor DarkGray
Write-Host ''

if ($env:LIA_NO_BROWSER -ne '1') {
    Start-Process $url
}

# ------------------------------------------------------------------ utilidades
function Responder($stream, $metodo, $codigo, $tipo, $dados) {
    $motivo = 'OK'
    if ($codigo -eq 400) { $motivo = 'Bad Request' }
    if ($codigo -eq 403) { $motivo = 'Forbidden' }
    if ($codigo -eq 404) { $motivo = 'Not Found' }
    if ($codigo -eq 500) { $motivo = 'Internal Server Error' }

    $cabecalho = "HTTP/1.1 $codigo $motivo`r`n" +
                 "Content-Type: $tipo`r`n" +
                 "Content-Length: $($dados.Length)`r`n" +
                 "Cache-Control: no-store`r`n" +
                 "Connection: close`r`n`r`n"

    $hb = [System.Text.Encoding]::ASCII.GetBytes($cabecalho)
    $stream.Write($hb, 0, $hb.Length)
    if ($metodo -ne 'HEAD' -and $dados.Length -gt 0) {
        $stream.Write($dados, 0, $dados.Length)
    }
    $stream.Flush()
}

function TipoDoArquivo($extensao) {
    switch ($extensao) {
        '.html'       { return 'text/html; charset=utf-8' }
        '.css'        { return 'text/css; charset=utf-8' }
        '.js'         { return 'application/javascript; charset=utf-8' }
        '.json'       { return 'application/json; charset=utf-8' }
        '.webmanifest'{ return 'application/manifest+json' }
        '.png'        { return 'image/png' }
        '.ico'        { return 'image/x-icon' }
        '.svg'        { return 'image/svg+xml' }
        '.md'         { return 'text/plain; charset=utf-8' }
        '.txt'        { return 'text/plain; charset=utf-8' }
        default       { return 'application/octet-stream' }
    }
}

$raizCompleta = [System.IO.Path]::GetFullPath($raiz)

# ------------------------------------------------------------------ servidor
while ($true) {
    $cliente = $null
    try {
        $cliente = $servidor.AcceptTcpClient()
        $cliente.ReceiveTimeout = 5000
        $stream = $cliente.GetStream()

        # le o cabecalho da requisicao (ate a linha em branco)
        $cabecalho = ''
        while ($true) {
            $b = $stream.ReadByte()
            if ($b -lt 0) { break }
            $cabecalho = $cabecalho + [char]$b
            if ($cabecalho.EndsWith("`r`n`r`n")) { break }
            if ($cabecalho.Length -gt 16384) { break }
        }

        if (-not $cabecalho) {
            $cliente.Close()
            continue
        }

        $linha = ($cabecalho -split "`r`n")[0]
        $partes = $linha -split ' '
        if ($partes.Length -lt 2) {
            $corpo = [System.Text.Encoding]::UTF8.GetBytes('Requisicao invalida')
            Responder $stream 'GET' 400 'text/plain; charset=utf-8' $corpo
            $cliente.Close()
            continue
        }

        $metodo = $partes[0].ToUpper()
        $caminho = $partes[1]

        if ($metodo -ne 'GET' -and $metodo -ne 'HEAD') {
            $corpo = [System.Text.Encoding]::UTF8.GetBytes(
                'Este servidor entrega apenas arquivos (GET). ' +
                'A rota ' + $caminho + ' nao existe aqui: para usar /api, rode o servidor do proprio app.')
            Responder $stream $metodo 405 'text/plain; charset=utf-8' $corpo
            Write-Host ('  405  ' + $metodo + ' ' + $caminho) -ForegroundColor DarkYellow
            $cliente.Close()
            continue
        }

        # remove querystring e decodifica caracteres escapados
        $caminho = $caminho.Split('?')[0]
        $caminho = [System.Uri]::UnescapeDataString($caminho)
        if ($caminho -eq '' -or $caminho -eq '/') {
            $caminho = '/index.html'
        }

        $relativo = $caminho.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        $arquivo = Join-Path $raiz $relativo
        $completo = [System.IO.Path]::GetFullPath($arquivo)

        # impede sair da pasta do app
        if (-not $completo.StartsWith($raizCompleta, [System.StringComparison]::OrdinalIgnoreCase)) {
            $corpo = [System.Text.Encoding]::UTF8.GetBytes('Acesso negado')
            Responder $stream $metodo 403 'text/plain; charset=utf-8' $corpo
            $cliente.Close()
            continue
        }

        if (-not (Test-Path -LiteralPath $completo -PathType Leaf)) {
            $corpo = [System.Text.Encoding]::UTF8.GetBytes('Arquivo nao encontrado: ' + $caminho)
            Responder $stream $metodo 404 'text/plain; charset=utf-8' $corpo
            Write-Host ('  404  ' + $caminho) -ForegroundColor DarkYellow
            $cliente.Close()
            continue
        }

        $dados = [System.IO.File]::ReadAllBytes($completo)
        $tipo = TipoDoArquivo ([System.IO.Path]::GetExtension($completo).ToLower())
        Responder $stream $metodo 200 $tipo $dados
        Write-Host ('  200  ' + $caminho) -ForegroundColor DarkGray

        $cliente.Close()
    } catch {
        if ($cliente) { try { $cliente.Close() } catch { } }
        Write-Host ('  erro: ' + $_.Exception.Message) -ForegroundColor DarkYellow
    }
}
