create database if not exists beetector character set utf8mb4 collate utf8mb4_unicode_ci;
use beetector;

create table users (
    user_id int auto_increment primary key,
    user_email varchar(255) not null unique,
    user_password varchar(255) not null,
    user_name varchar(255),
    user_created_at timestamp not null default current_timestamp,
    user_role varchar(20) not null default 'user',
    billing_email varchar(255) null,               -- vazio = usa user_email
    billing_name varchar(255) null,
    billing_nif varchar(20) null
);

create table addresses (
    address_id int auto_increment primary key,
    user_id int not null,
    address_label varchar(50) null,                -- ex.: 'Casa', 'Apiario'
    recipient_name varchar(255) not null,
    address_line1 varchar(255) not null,
    postal_code varchar(20) not null,
    city varchar(100) not null,
    country char(2) not null default 'PT',
    phone varchar(30) null,
    address_type varchar(20) not null,                -- 'shipping' or 'billing'
    is_default boolean not null default false,
    -- garante no maximo UMA morada predefinida por utilizador
    default_flag tinyint generated always as (if(is_default, 1, null)) stored,
    address_created_at timestamp not null default current_timestamp,
    foreign key (user_id) references users(user_id) on delete cascade,
    unique key uq_address_default (user_id, default_flag)
);

create table apiaries (
    apiary_id int auto_increment primary key,
    apiary_claim_code varchar(50) not null unique, -- codigo usado para ativar o apiario
    user_id int null,
    apiary_name varchar(100) not null,
    apiary_lat decimal(9,6),
    apiary_lon decimal(9,6),
    apiary_created_at timestamp not null default current_timestamp,
    foreign key (user_id) references users(user_id) on delete set null
);

create table payments (
    payment_id int auto_increment primary key,
    user_id int not null,
    amount decimal(10,2) not null,
    paid_at timestamp not null default current_timestamp,
    order_status enum('encomendado', 'preparado', 'enviado', 'entregue', 'cancelado')
        not null default 'encomendado',
    shipping_address_id int null,                  -- fica nulo se a morada for apagada
    tracking_code varchar(100) null,
    invoice_url varchar(500) null,
    foreign key (user_id) references users(user_id) on delete cascade,
    foreign key (shipping_address_id) references addresses(address_id) on delete set null,
    index idx_user_payment (user_id)
);

create table gateways (
    gateway_id int auto_increment primary key,
    dev_eui char(16) not null unique,
    ttn_device_id varchar(100) not null unique,
    user_id int null,
    battery_mv smallint unsigned null,             -- ultima bateria do S3
    battery_pct tinyint unsigned null,
    last_seen_at timestamp null,
    gateway_created_at timestamp not null default current_timestamp,
    foreign key (user_id) references users(user_id) on delete set null
);

create table hives (
    hive_id int auto_increment primary key,
    hive_claim_code varchar(50) not null unique,   -- xxx-xxxx-xxxx
    payment_id int not null,
    user_id int null,
    apiary_id int null,
    gateway_id int null,                           -- preenchido no 1.o uplink do S3 que a ve
    hive_name varchar(100),
    hive_serial varchar(50) null unique,
    c6_id char(6) null unique,                     -- ultimos 3 bytes do MAC BLE do C6, ex. '8ed50a'
    hive_lat decimal(9,6) null,                    -- localizacao dada no claim
    hive_lon decimal(9,6) null,
    battery_percentage tinyint unsigned null,      -- ultima bateria do C6
    hive_activated_at timestamp null,
    favorite boolean not null default false,
    foreign key (payment_id) references payments(payment_id) on delete cascade,
    foreign key (user_id) references users(user_id) on delete set null,
    foreign key (apiary_id) references apiaries(apiary_id) on delete set null,
    foreign key (gateway_id) references gateways(gateway_id) on delete set null
);

create table uplinks (
    uplink_id bigint auto_increment primary key,
    gateway_id int not null,
    received_at datetime(3) not null,
    f_cnt int unsigned,
    gateway_battery_mv smallint unsigned null,     -- bateria do S3 neste uplink
    gateway_battery_pct tinyint unsigned null,
    rssi smallint,                                 -- sinal LoRa (metadados do TTN)
    snr decimal(4,1),
    ttn_gateway_id varchar(100),                   -- gateway LoRa do TTN que recebeu
    foreign key (gateway_id) references gateways(gateway_id) on delete cascade,
    unique key uq_gateway_time (gateway_id, received_at)
);

create table readings (
    reading_id bigint auto_increment primary key,
    uplink_id bigint not null,
    hive_id int not null,
    received_at datetime(3) not null,
    temperature decimal(4,1),                      -- em graus Celsius
    humidity_pct decimal(4,1),
    bee_count smallint unsigned,                   -- contador acumulado (volta a 0 aos 65535 ou ao reiniciar o C6)
    audio_level_db decimal(5,1),                   -- pico de som (dBFS) desde o uplink anterior
    beehive_fall boolean null,
    audio_freq_hz smallint unsigned,
    state_code tinyint unsigned null,              -- 0 SEM_SINAL, 1 CALMA, 2 ATIVA, 3 SEM_RAINHA, 4 ALARME
    state_worst_code tinyint unsigned null,        -- pior estado desde o uplink anterior
    battery_mv smallint unsigned null,             -- bateria do C6
    battery_pct tinyint unsigned null,
    foreign key (uplink_id) references uplinks(uplink_id) on delete cascade,
    foreign key (hive_id) references hives(hive_id) on delete cascade,
    unique key uq_hive_time (hive_id, received_at)
);

create table inspections (
    inspection_id int auto_increment primary key,
    hive_id int not null,
    user_id int not null,
    inspected_at datetime not null,
    has_queen boolean null,
    invasion_observed boolean null,
    note text,
    foreign key (hive_id) references hives(hive_id) on delete cascade,
    foreign key (user_id) references users(user_id) on delete cascade
);

create table events (
    event_id bigint auto_increment primary key,
    hive_id int not null,
    event_type varchar(50) not null default 'STATE_CHANGED',
    state_code tinyint unsigned not null,
    previous_state tinyint unsigned null,
    started_at datetime(3) not null,
    notified_at timestamp null,
    read_at datetime(3) null,
    foreign key (hive_id) references hives(hive_id) on delete cascade,
    index idx_hive_event (hive_id, started_at),
    observed_value decimal(10,2) null,
    reference_value decimal(10,2) null,
    threshold_value decimal(10,2) null,
    change_percent decimal(8,2) null
);

create or replace view hive_overview as
select h.hive_id,
       h.user_id,
       h.apiary_id,
       h.hive_name,
       h.favorite,
       h.hive_lat,
       h.hive_lon,
       h.battery_percentage,
       r.received_at       as last_reading_at,
       r.temperature,
       r.humidity_pct,
       r.audio_level_db,
       r.audio_freq_hz,
       r.state_code        as current_state,
       r.state_worst_code,
       (select e.started_at from events e
         where e.hive_id = h.hive_id
         order by e.started_at desc limit 1) as state_since
  from hives h
  left join readings r
    on r.hive_id = h.hive_id
   and r.received_at = (select max(r2.received_at) from readings r2 where r2.hive_id = h.hive_id);


drop procedure if exists claim_hive;

delimiter //
create procedure claim_hive(
    in p_user_id int,
    in p_claim_code varchar(50),
    in p_lat decimal(9,6),
    in p_lon decimal(9,6),
    in p_apiary_id int            -- pode ser null
)
begin
    declare v_rows int default 0;
    declare v_apiary int default null;
    declare v_code varchar(50);

    declare exit handler for sqlexception
    begin
        rollback;
        resignal;
    end;

    set v_code = trim(p_claim_code);

    if p_user_id is null or v_code is null or v_code = '' then
        signal sqlstate '45000' set message_text = 'Dados de ativacao invalidos';
    end if;

    if p_lat is null or p_lon is null
       or p_lat not between -90 and 90
       or p_lon not between -180 and 180 then
        signal sqlstate '45000' set message_text = 'Localizacao invalida';
    end if;

    -- se for indicado um apiario, tem de ser deste utilizador
    if p_apiary_id is not null then
        select apiary_id into v_apiary
          from apiaries
         where apiary_id = p_apiary_id and user_id = p_user_id;

        if v_apiary is null then
            signal sqlstate '45000' set message_text = 'Apiario invalido ou sem permissao';
        end if;
    end if;

    start transaction;

        update hives
           set user_id = p_user_id,
               apiary_id = v_apiary,
               hive_lat = p_lat,
               hive_lon = p_lon,
               hive_activated_at = now()
         where hive_claim_code = v_code
           and user_id is null;          -- impede reutilizar um claim code ja ativado

        set v_rows = row_count();

        if v_rows = 1 then
            update gateways g
              join hives h on h.gateway_id = g.gateway_id
               set g.user_id = p_user_id
             where h.hive_claim_code = v_code
               and g.user_id is null;
        end if;

    commit;

    select v_rows as claimed;            -- 1 = ativada, 0 = codigo invalido ou ja usado
end//
delimiter ;

drop procedure if exists claim_apiary;

delimiter //
create procedure claim_apiary(
    in p_user_id int,
    in p_claim_code varchar(50)
)
begin
    declare v_rows int default 0;
    declare v_code varchar(50);

    declare exit handler for sqlexception
    begin
        rollback;
        resignal;
    end;

    set v_code = trim(p_claim_code);

    if p_user_id is null or v_code is null or v_code = '' then
        signal sqlstate '45000' set message_text = 'Dados de ativacao invalidos';
    end if;

    start transaction;

        update apiaries
           set user_id = p_user_id
         where apiary_claim_code = v_code
           and user_id is null;

        set v_rows = row_count();

    commit;

    select v_rows as claimed;
end//
delimiter ;