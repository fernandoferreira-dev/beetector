var ESTADOS = ["SEM_SINAL", "CALMA", "ATIVA", "SEM_RAINHA", "ALARME"];
var REC_NEW = 13;   // registo atual: 11 bytes de dados + 2 de bateria do C6
var REC_OLD = 11;   // registo antigo (sem bateria)
var HDR_NEW = 2;    // formato anterior: 2 bytes de bateria do S3
var HDR_MPU = 8;    // formato atual: 2 bytes bateria S3 + 6 bytes MPU (ax, ay, az)

// Curva tipica de uma LiPo / Li-ion de 1 celula (mV -> %)
var BAT_CURVA = [
  [4200, 100], [4150, 95], [4110, 90], [4080, 85], [4020, 80], [3980, 75],
  [3950, 70], [3910, 65], [3870, 60], [3850, 55], [3840, 50], [3820, 45],
  [3800, 40], [3790, 35], [3770, 30], [3750, 25], [3730, 20], [3710, 15],
  [3690, 10], [3610, 5], [3270, 0]
];

function hex2(v) {
  return (v < 16 ? "0" : "") + v.toString(16);
}

function u16(b, o) {
  return b[o] | (b[o + 1] << 8);
}

function i16(b, o) {
  return ((b[o] | (b[o + 1] << 8)) << 16) >> 16;
}

// 0xFFFF = sem bateria / divisor nao ligado
function batMv(b, o) {
  var v = u16(b, o);
  return v === 0xFFFF ? null : v;
}

function batPct(mv) {
  if (mv === null || mv === undefined) return null;
  if (mv >= BAT_CURVA[0][0]) return 100;
  for (var i = 1; i < BAT_CURVA.length; i++) {
    var hi = BAT_CURVA[i - 1];
    var lo = BAT_CURVA[i];
    if (mv >= lo[0]) {
      return Math.round(lo[1] + (hi[1] - lo[1]) * (mv - lo[0]) / (hi[0] - lo[0]));
    }
  }
  return 0;
}

function estadoTexto(code) {
  return (code >= 0 && code < ESTADOS.length) ? ESTADOS[code] : "DESCONHECIDO";
}

function decodeRecord(b, o, comBateria) {
  var t10 = i16(b, o);                         // int16 com sinal
  var sound = (b[o + 3] << 24) >> 24;          // int8 com sinal
  var worst = b[o + 6] & 0x0F;
  var last = (b[o + 6] >> 4) & 0x0F;

  var rec = {
    c6_id: hex2(b[o + 8]) + hex2(b[o + 9]) + hex2(b[o + 10]), // lookup em hives.c6_id (minusculas)
    temperature: t10 === 0x7FFF ? null : t10 / 10,
    humidity_pct: b[o + 2] === 0xFF ? null : b[o + 2],
    bee_count: u16(b, o + 4),
    audio_level_db: sound,
    audio_freq_hz: b[o + 7] * 4,
    state_code: last,
    state_worst_code: worst,
    state_text: estadoTexto(last),
    state_worst_text: estadoTexto(worst),
    battery_mv: null,
    battery_pct: null
  };

  if (comBateria) {
    var mv = batMv(b, o + 11);
    rec.battery_mv = mv;
    rec.battery_pct = batPct(mv);
  }
  return rec;
}

function decodeUplink(input) {
  if (!input || !Array.isArray(input.bytes)) {
    return { errors: ["Payload invalido: bytes em falta"] };
  }

  var b = input.bytes;
  var n = b.length;
  var fPort = input.fPort || 1;
  var i;
  var warnings = [];

  // Resultado do Scan de Emparelhamento
  if (fPort === 2) {
    if (n < 5) {
      return { errors: ["Payload de scan invalido: " + n] };
    }
    var status = b[0];
    var rssi = (b[4] << 24) >> 24;
    var found = (status === 1);
    return {
      data: {
        type: "pair_scan",
        found: found,
        c6_id: found ? (hex2(b[1]) + hex2(b[2]) + hex2(b[3])) : null,
        rssi: rssi
      }
    };
  }

  // Uplink Normal
  var fitsMpu = n >= HDR_MPU && (n - HDR_MPU) % REC_NEW === 0;
  var fitsNew = n >= HDR_NEW + REC_NEW && (n - HDR_NEW) % REC_NEW === 0;
  var fitsOld = n >= REC_OLD && n % REC_OLD === 0;

  if (fitsNew && fitsOld) {
    warnings.push("Tamanho ambiguo (" + n + " bytes): assumido formato atual (13 bytes/hive)");
  }

  var result;

  // Formato atual: 2 bytes bateria S3 + 6 bytes MPU + N registos de 13 bytes
  if (fitsMpu) {
    var gmvM = batMv(b, 0);
    var hivesM = [];
    for (i = HDR_MPU; i < n; i += REC_NEW) hivesM.push(decodeRecord(b, i, true));
    result = {
      data: {
        type: "telemetry",
        gateway_battery_mv: gmvM,          // -> uplinks.gateway_battery_mv
        gateway_battery_pct: batPct(gmvM), // -> uplinks.gateway_battery_pct
        mpu: {
          ax: i16(b, 2),
          ay: i16(b, 4),
          az: i16(b, 6)
        },
        hive_count: hivesM.length,
        hives: hivesM
      }
    };
  }
  // Formato anterior: 2 bytes bateria S3 + N registos de 13 bytes (sem MPU)
  else if (fitsNew) {
    var gmv = batMv(b, 0);
    var hives = [];
    for (i = HDR_NEW; i < n; i += REC_NEW) hives.push(decodeRecord(b, i, true));
    result = {
      data: {
        type: "telemetry",
        gateway_battery_mv: gmv,
        gateway_battery_pct: batPct(gmv),
        mpu: null,
        hive_count: hives.length,
        hives: hives
      }
    };
  }
  // Formato antigo: N registos de 11 bytes, sem bateria nem MPU
  else if (fitsOld) {
    var old = [];
    for (i = 0; i < n; i += REC_OLD) old.push(decodeRecord(b, i, false));
    result = {
      data: {
        type: "telemetry",
        gateway_battery_mv: null,
        gateway_battery_pct: null,
        mpu: null,
        hive_count: old.length,
        hives: old
      }
    };
  } else {
    return { errors: ["Tamanho de payload invalido: " + n] };
  }

  if (warnings.length > 0) result.warnings = warnings;
  return result;
}