#Requires -RunAsAdministrator
# PROVA OASIS DEMO SUL TELEFONO (solo dati DEMO). Da eseguire come amministratore.
#
# Cosa fa, in ordine:
#   1. controlli: Python e server presenti, durata 1-180 minuti, porta 8642 non già in ascolto sulla rete;
#      se è rimasta la regola di una prova interrotta (stesso nome esatto) la toglie;
#   2. trova l'indirizzo del PC sulla Wi-Fi (solo indirizzi privati) e il profilo di rete (che NON cambia);
#   3. crea UNA regola firewall temporanea: ingresso, TCP 8642, solo dalla rete locale (LocalSubnet),
#      solo per il python.exe dell'utente, solo sul profilo di rete attuale; poi la rilegge e controlla
#      che sia davvero così, altrimenti la toglie e si ferma;
#   4. avvia il server ristretto (solo /oasis/, si spegne da solo dopo $Minuti minuti);
#   5. alla fine, in ogni caso (spegnimento automatico, Ctrl+C, errore), toglie la regola e controlla
#      che la regola non esista più e che la porta non sia in ascolto.
# Nessun'altra regola del firewall, nessuna impostazione di Windows e nessun profilo di rete vengono toccati.
# Se la finestra viene chiusa con la X la pulizia non parte: eseguire pulisci_prova_telefono.ps1
# (oppure rilanciare questo script, che toglie la regola rimasta).
param(
  [ValidateRange(1, 180)][int]$Minuti = 60,
  [string]$Interfaccia = 'Wi-Fi'
)
$ErrorActionPreference = 'Stop'
$Nome   = 'OASIS DEMO prova smartphone (temporanea)'
$Porta  = 8642
$Python = Join-Path $env:LOCALAPPDATA 'Programs\Python\Python312\python.exe'
$Server = Join-Path $PSScriptRoot 'server_prova_lan.py'

# 1. controlli prima di toccare qualsiasi cosa
if (-not (Test-Path -LiteralPath $Python -PathType Leaf)) { throw "Python non trovato in $Python (lo script va lanciato dall'utente che ha installato Python)." }
if (-not (Test-Path -LiteralPath $Server -PathType Leaf)) { throw "Server di prova non trovato in $Server" }
if (Get-NetFirewallRule -DisplayName $Nome -ErrorAction SilentlyContinue) {
  Remove-NetFirewallRule -DisplayName $Nome
  Write-Host "Tolta la regola rimasta da una prova precedente interrotta ('$Nome')." -ForegroundColor Yellow
}
$giaInAscolto = Get-NetTCPConnection -LocalPort $Porta -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalAddress -ne '127.0.0.1' }
if ($giaInAscolto) { throw "La porta $Porta è già in ascolto sulla rete (processo $($giaInAscolto[0].OwningProcess)): nessuna regola creata." }

# 2. indirizzo e profilo di rete (solo lettura)
$indirizzo = Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias $Interfaccia -ErrorAction Stop |
  Where-Object { $_.IPAddress -match '^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)' } | Select-Object -First 1
if (-not $indirizzo) { throw "Nessun indirizzo privato sull'interfaccia '$Interfaccia': il PC è collegato alla Wi-Fi locale? Nessuna regola creata." }
$Ip = $indirizzo.IPAddress
$categoria = (Get-NetConnectionProfile -InterfaceAlias $Interfaccia).NetworkCategory.ToString()
$Profilo = switch ($categoria) { 'DomainAuthenticated' { 'Domain' } 'Private' { 'Private' } default { 'Public' } }

Write-Host ''
Write-Host "Indirizzo del PC: $Ip  (rete: $categoria; il profilo non viene modificato)"
try {
  # 3. regola temporanea, poi verifica di quello che Windows ha davvero registrato
  New-NetFirewallRule -DisplayName $Nome -Description 'Prova OASIS DEMO sul telefono. Temporanea: viene eliminata alla chiusura del server.' `
    -Direction Inbound -Action Allow -Protocol TCP -LocalPort $Porta -RemoteAddress LocalSubnet `
    -Program $Python -Profile $Profilo | Out-Null
  $regola = Get-NetFirewallRule -DisplayName $Nome
  $porte  = $regola | Get-NetFirewallPortFilter
  $reti   = $regola | Get-NetFirewallAddressFilter
  $app    = $regola | Get-NetFirewallApplicationFilter
  # ogni condizione tra parentesi: in PowerShell la virgola ha la precedenza sui confronti
  $controlli = @(
    (@($regola).Count -eq 1), ("$($regola.Direction)" -eq 'Inbound'), ("$($regola.Action)" -eq 'Allow'),
    ("$($porte.Protocol)" -eq 'TCP'), ("$($porte.LocalPort)" -eq "$Porta"),
    ("$($reti.RemoteAddress)" -eq 'LocalSubnet'), ("$($app.Program)" -eq $Python)
  )
  if ($controlli -contains $false) { throw 'La regola creata non corrisponde ai limiti previsti: la tolgo e mi fermo.' }
  Write-Host "Regola temporanea verificata: ingresso, TCP $($porte.LocalPort), da $($reti.RemoteAddress), solo $($app.Program), profilo $($regola.Profile)."
  Write-Host ''
  Write-Host "Sul telefono (stessa rete Wi-Fi) aprire:  http://${Ip}:$Porta/oasis/" -ForegroundColor Cyan
  Write-Host "Per finire: Ctrl+C in questa finestra (oppure si spegne da solo dopo $Minuti minuti)."
  Write-Host ''
  # 4. server ristretto (in primo piano: lo script prosegue quando il server si spegne)
  & $Python $Server --ip $Ip --porta $Porta --minuti $Minuti
  if ($LASTEXITCODE -ne 0) { Write-Host "Il server si è chiuso con un errore (codice $LASTEXITCODE)." -ForegroundColor Red }
}
finally {
  # 5. pulizia, in ogni caso
  Remove-NetFirewallRule -DisplayName $Nome -ErrorAction SilentlyContinue
  $resta  = Get-NetFirewallRule -DisplayName $Nome -ErrorAction SilentlyContinue
  $aperta = Get-NetTCPConnection -LocalPort $Porta -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalAddress -eq $Ip }
  Write-Host ''
  if ($resta) { Write-Host "ATTENZIONE: la regola '$Nome' è ancora presente. Eseguire pulisci_prova_telefono.ps1." -ForegroundColor Red }
  else { Write-Host 'Regola temporanea eliminata.' -ForegroundColor Green }
  if ($aperta) { Write-Host "ATTENZIONE: la porta $Porta è ancora in ascolto su $Ip." -ForegroundColor Red }
  else { Write-Host "Server spento: porta $Porta non in ascolto sulla rete." -ForegroundColor Green }
}
